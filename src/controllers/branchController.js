import { pool } from '../config/db.js';

export const getAllBranches = async (req, res) => {
  try {
    const isAuthenticated = !!req.user;
    
    let query = `
      SELECT 
        id, 
        name, 
        description,
        created_at
      FROM branches 
      ORDER BY name
    `;
    
    const [branches] = await pool.query(query);
    
    // If authenticated, add statistics
    const branchesWithData = await Promise.all(
      branches.map(async (branch) => {
        const basicData = {
          id: branch.id,
          name: branch.name,
          description: branch.description,
          created_at: branch.created_at
        };
        
        if (isAuthenticated) {
          const [stats] = await pool.query(`
            SELECT 
              COUNT(DISTINCT i.id) as total_items,
              SUM(i.quantity) as total_quantity,
              COUNT(DISTINCT i.category_id) as categories_count,
              MAX(i.last_updated) as last_updated
            FROM items i
            WHERE i.branch_id = ?
          `, [branch.id]);
          
          return {
            ...basicData,
            stats: {
              items: stats[0].total_items || 0,
              quantity: stats[0].total_quantity || 0,
              categories: stats[0].categories_count || 0,
              last_updated: stats[0].last_updated
            }
          };
        }
        
        return basicData;
      })
    );
    
    res.json({
      success: true,
      authenticated: isAuthenticated,
      data: branchesWithData
    });
  } catch (error) {
    console.error('Get branches error:', error);
    res.status(500).json({ 
      success: false,
      message: error.message 
    });
  }
};

export const getBranch = async (req, res) => {
  try {
    const { branchId } = req.params;
    const isAuthenticated = !!req.user;
    
    const [branches] = await pool.query(
      'SELECT * FROM branches WHERE id = ?', 
      [branchId]
    );
    
    if (branches.length === 0) {
      return res.status(404).json({ 
        success: false,
        message: 'Branch not found' 
      });
    }
    
    const branch = branches[0];
    
    // Get categories for this branch
    const [categories] = await pool.query(`
      SELECT 
        c.*,
        COUNT(i.id) as item_count,
        SUM(i.quantity) as total_quantity
      FROM categories c
      LEFT JOIN items i ON c.id = i.category_id AND i.branch_id = ?
      GROUP BY c.id
      ORDER BY c.name
    `, [branchId]);
    
    const response = {
      ...branch,
      categories: categories.map(cat => ({
        id: cat.id,
        name: cat.name,
        description: cat.description,
        item_count: cat.item_count,
        total_quantity: cat.total_quantity
      }))
    };
    
    // Add detailed stats if authenticated
    if (isAuthenticated) {
      const [stats] = await pool.query(`
        SELECT 
          COUNT(DISTINCT i.id) as total_items,
          SUM(i.quantity) as total_quantity,
          COUNT(DISTINCT i.category_id) as categories_count,
          COUNT(CASE WHEN i.quantity = 0 THEN 1 END) as out_of_stock,
          COUNT(CASE WHEN i.quantity <= 5 AND i.quantity > 0 THEN 1 END) as low_stock
        FROM items i
        WHERE i.branch_id = ?
      `, [branchId]);
      
      response.stats = stats[0];
    }
    
    res.json({
      success: true,
      authenticated: isAuthenticated,
      data: response
    });
  } catch (error) {
    console.error('Get branch error:', error);
    res.status(500).json({ 
      success: false,
      message: error.message 
    });
  }
};

export const createBranch = async (req, res) => {
  if (!req.user) {
    return res.status(401).json({ 
      success: false,
      message: 'Authentication required' 
    });
  }
  
  if (req.user.userType !== 'admin') {
    return res.status(403).json({ 
      success: false,
      message: 'Admin access required' 
    });
  }
  
  try {
    const { name, description } = req.body; // Removed location parameter
    
    if (!name) {
      return res.status(400).json({ 
        success: false,
        message: 'Branch name is required' 
      });
    }
    
    const [result] = await pool.query(
      'INSERT INTO branches (name, description) VALUES (?, ?)',
      [name, description || null]
    );
    
    const [newBranch] = await pool.query(
      'SELECT * FROM branches WHERE id = ?',
      [result.insertId]
    );
    
    res.status(201).json({
      success: true,
      message: 'Branch created successfully',
      data: newBranch[0]
    });
  } catch (error) {
    console.error('Create branch error:', error);
    res.status(500).json({ 
      success: false,
      message: error.message 
    });
  }
};


// Add to branchController.js
export const getBranchCategories = async (req, res) => {
  try {
    const { branchId } = req.params;
    
    const [categories] = await pool.query(`
      SELECT 
        c.*,
        COUNT(i.id) as item_count,
        SUM(i.quantity) as total_quantity,
        COUNT(CASE WHEN i.quantity <= 5 THEN 1 END) as low_stock_count
      FROM categories c
      LEFT JOIN items i ON c.id = i.category_id AND i.branch_id = ?
      GROUP BY c.id
      ORDER BY c.name
    `, [branchId]);
    
    res.json({
      success: true,
      data: categories
    });
  } catch (error) {
    console.error('Get branch categories error:', error);
    res.status(500).json({ 
      success: false,
      message: error.message 
    });
  }
};