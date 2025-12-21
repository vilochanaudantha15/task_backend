import { pool } from '../config/db.js';

export const getAllCategories = async (req, res) => {
  try {
    const isAuthenticated = !!req.user;
    
    const [categories] = await pool.query(`
      SELECT 
        id,
        name,
        description,
        created_at
      FROM categories 
      ORDER BY name
    `);
    
    // If authenticated, add item counts across all branches
    if (isAuthenticated) {
      const categoriesWithStats = await Promise.all(
        categories.map(async (category) => {
          const [stats] = await pool.query(`
            SELECT 
              COUNT(i.id) as total_items,
              SUM(i.quantity) as total_quantity,
              COUNT(DISTINCT i.branch_id) as branches_count
            FROM items i
            WHERE i.category_id = ?
          `, [category.id]);
          
          return {
            ...category,
            stats: {
              items: stats[0].total_items || 0,
              quantity: stats[0].total_quantity || 0,
              branches: stats[0].branches_count || 0
            }
          };
        })
      );
      
      return res.json({
        success: true,
        authenticated: true,
        data: categoriesWithStats
      });
    }
    
    res.json({
      success: true,
      authenticated: false,
      data: categories
    });
  } catch (error) {
    console.error('Get categories error:', error);
    res.status(500).json({ 
      success: false,
      message: error.message 
    });
  }
};

export const getCategoryItems = async (req, res) => {
  try {
    const { branchId, categoryId } = req.params;
    const { search, condition } = req.query;
    const isAuthenticated = !!req.user;
    
    // FIX: Convert branch name to ID if needed
    let actualBranchId = branchId;
    
    // If branchId is a name (like 'bmhpp'), try to find its ID
    if (isNaN(branchId)) {
      const [branch] = await pool.query(
        'SELECT id FROM branches WHERE name = ?',
        [branchId]
      );
      if (branch[0]) {
        actualBranchId = branch[0].id;
      }
    }
    
    let query = `
      SELECT 
        i.id,
        i.item_name,
        i.description,
        i.quantity,
        i.item_condition,
        i.created_at,
        GROUP_CONCAT(img.image_path) as images,
        CASE 
          WHEN i.quantity = 0 THEN 'critical'
          WHEN i.quantity <= 5 THEN 'low'
          ELSE 'normal'
        END as stock_status
      FROM items i
      LEFT JOIN item_images img ON i.id = img.item_id
      WHERE i.branch_id = ? AND i.category_id = ?
    `;
    
    const params = [actualBranchId, categoryId];
    
    if (search) {
      query += ` AND (i.item_name LIKE ? OR i.description LIKE ?)`;
      params.push(`%${search}%`, `%${search}%`);
    }
    
    if (condition) {
      query += ` AND i.item_condition = ?`;
      params.push(condition);
    }
    
    query += ` GROUP BY i.id ORDER BY i.created_at DESC`;
    
    const [items] = await pool.query(query, params);
    
    // Format images
    const formattedItems = items.map(item => ({
      ...item,
      images: item.images ? item.images.split(',').map(path => ({ path })) : []
    }));

    // Get category stats
    const [stats] = await pool.query(`
      SELECT 
        COUNT(*) as total_items,
        SUM(quantity) as total_quantity,
        SUM(CASE WHEN quantity = 0 THEN 1 ELSE 0 END) as out_of_stock,
        SUM(CASE WHEN quantity <= 5 AND quantity > 0 THEN 1 ELSE 0 END) as low_stock
      FROM items 
      WHERE branch_id = ? AND category_id = ?
    `, [actualBranchId, categoryId]);

    res.json({
      success: true,
      authenticated: isAuthenticated,
      data: {
        items: formattedItems,
        stats: stats[0]
      }
    });
  } catch (error) {
    console.error('Get category items error:', error);
    res.status(500).json({ 
      success: false,
      message: error.message 
    });
  }
};

export const getCategory = async (req, res) => {
  try {
    const { categoryId } = req.params;
    const isAuthenticated = !!req.user;
    
    const [categories] = await pool.query(
      'SELECT * FROM categories WHERE id = ?', 
      [categoryId]
    );
    
    if (categories.length === 0) {
      return res.status(404).json({ 
        success: false,
        message: 'Category not found' 
      });
    }
    
    const category = categories[0];
    
    // Get branch distribution for this category
    const [branchDistribution] = await pool.query(`
      SELECT 
        b.id,
        b.name,
        b.description,  
        COUNT(i.id) as item_count,
        SUM(i.quantity) as total_quantity
      FROM branches b
      LEFT JOIN items i ON b.id = i.branch_id AND i.category_id = ?
      GROUP BY b.id
      ORDER BY b.name
    `, [categoryId]);
    
    const response = {
      ...category,
      branch_distribution: branchDistribution
    };
    
    // Add admin data if authenticated admin
    if (isAuthenticated && req.user.userType === 'admin') {
      const [adminStats] = await pool.query(`
        SELECT 
          COUNT(DISTINCT i.branch_id) as total_branches,
          SUM(i.quantity) as total_quantity_all_branches,
          AVG(i.quantity) as average_quantity_per_item
        FROM items i
        WHERE i.category_id = ?
      `, [categoryId]);
      
      response.admin_stats = adminStats[0];
    }
    
    res.json({
      success: true,
      authenticated: isAuthenticated,
      data: response
    });
  } catch (error) {
    console.error('Get category error:', error);
    res.status(500).json({ 
      success: false,
      message: error.message 
    });
  }
};