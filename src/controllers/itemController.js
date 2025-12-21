import { pool } from '../config/db.js';

export const getItem = async (req, res) => {
  try {
    const { itemId } = req.params;
    const isAuthenticated = !!req.user;
    
    const [items] = await pool.query(`
      SELECT 
        i.*,
        b.name as branch_name,
        c.name as category_name,
        GROUP_CONCAT(img.image_path) as images,
        u.name as added_by_name
      FROM items i
      LEFT JOIN branches b ON i.branch_id = b.id
      LEFT JOIN categories c ON i.category_id = c.id
      LEFT JOIN item_images img ON i.id = img.item_id
      LEFT JOIN users u ON i.added_by = u.id
      WHERE i.id = ?
      GROUP BY i.id
    `, [itemId]);
    
    if (items.length === 0) {
      return res.status(404).json({ 
        success: false,
        message: 'Item not found' 
      });
    }
    
    const item = items[0];
    
    // Format images
    item.images = item.images ? item.images.split(',').map(path => ({ path })) : [];
    
    // Add stock status
    item.stock_status = item.quantity === 0 ? 'critical' : 
                       item.quantity <= 5 ? 'low' : 'normal';
    
    // Remove sensitive data for public users
    if (!isAuthenticated) {
      delete item.added_by;
      delete item.added_by_name;
    }
    
    res.json({
      success: true,
      authenticated: isAuthenticated,
      data: item
    });
  } catch (error) {
    console.error('Get item error:', error);
    res.status(500).json({ 
      success: false,
      message: error.message 
    });
  }
};

export const createItem = async (req, res) => {
  if (!req.user) {
    return res.status(401).json({ 
      success: false,
      message: 'Authentication required' 
    });
  }
  
  try {
    const {
      branch_id,
      category_id,
      item_name,
      description,
      quantity,
      item_condition
    } = req.body;

    if (!branch_id || !category_id || !item_name || quantity === undefined) {
      return res.status(400).json({ 
        success: false,
        message: 'Required fields missing' 
      });
    }

    const validConditions = ['new', 'like-new', 'good', 'fair', 'poor'];
    if (item_condition && !validConditions.includes(item_condition)) {
      return res.status(400).json({ 
        success: false,
        message: 'Invalid condition' 
      });
    }

    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();

      const [result] = await connection.query(
        `INSERT INTO items 
         (branch_id, category_id, item_name, description, quantity, item_condition, added_by) 
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          branch_id,
          category_id,
          item_name,
          description || null,
          parseInt(quantity),
          item_condition || 'good',
          req.user.id
        ]
      );

      const itemId = result.insertId;

      // Handle image uploads
      if (req.files?.length) {
        for (const [index, file] of req.files.entries()) {
          await connection.query(
            `INSERT INTO item_images (item_id, image_path, is_primary) 
             VALUES (?, ?, ?)`,
            [itemId, `/uploads/${file.filename}`, index === 0]
          );
        }
      }

      await connection.commit();
      
      // Get the created item
      const [newItem] = await connection.query(`
        SELECT i.*, 
               b.name as branch_name,
               c.name as category_name
        FROM items i
        LEFT JOIN branches b ON i.branch_id = b.id
        LEFT JOIN categories c ON i.category_id = c.id
        WHERE i.id = ?
      `, [itemId]);

      res.status(201).json({
        success: true,
        message: 'Item created successfully',
        data: newItem[0]
      });

    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  } catch (error) {
    console.error('Create item error:', error);
    res.status(500).json({ 
      success: false,
      message: error.message 
    });
  }
};

export const updateItem = async (req, res) => {
  if (!req.user) {
    return res.status(401).json({ 
      success: false,
      message: 'Authentication required' 
    });
  }
  
  try {
    const { itemId } = req.params;
    const {
      item_name,
      description,
      quantity,
      item_condition
    } = req.body;

    // Check if item exists and user has permission
    const [existingItems] = await pool.query(
      'SELECT added_by FROM items WHERE id = ?',
      [itemId]
    );
    
    if (existingItems.length === 0) {
      return res.status(404).json({ 
        success: false,
        message: 'Item not found' 
      });
    }
    
    // Only allow admin or original creator to update
    if (req.user.userType !== 'admin' && existingItems[0].added_by !== req.user.id) {
      return res.status(403).json({ 
        success: false,
        message: 'Permission denied' 
      });
    }

    const updateData = {};
    if (item_name !== undefined) updateData.item_name = item_name;
    if (description !== undefined) updateData.description = description;
    if (quantity !== undefined) updateData.quantity = parseInt(quantity);
    if (item_condition !== undefined) updateData.item_condition = item_condition;
    
    if (Object.keys(updateData).length === 0) {
      return res.status(400).json({ 
        success: false,
        message: 'No data to update' 
      });
    }

    await pool.query(
      'UPDATE items SET ? WHERE id = ?',
      [updateData, itemId]
    );

    // Get updated item
    const [updatedItem] = await pool.query(`
      SELECT i.*, 
             b.name as branch_name,
             c.name as category_name
      FROM items i
      LEFT JOIN branches b ON i.branch_id = b.id
      LEFT JOIN categories c ON i.category_id = c.id
      WHERE i.id = ?
    `, [itemId]);

    res.json({
      success: true,
      message: 'Item updated successfully',
      data: updatedItem[0]
    });

  } catch (error) {
    console.error('Update item error:', error);
    res.status(500).json({ 
      success: false,
      message: error.message 
    });
  }
};

export const deleteItem = async (req, res) => {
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
    const { itemId } = req.params;

    const [result] = await pool.query(
      'DELETE FROM items WHERE id = ?',
      [itemId]
    );
    
    if (result.affectedRows === 0) {
      return res.status(404).json({ 
        success: false,
        message: 'Item not found' 
      });
    }

    res.json({
      success: true,
      message: 'Item deleted successfully'
    });

  } catch (error) {
    console.error('Delete item error:', error);
    res.status(500).json({ 
      success: false,
      message: error.message 
    });
  }
};

export const searchItems = async (req, res) => {
  try {
    const { q, branch, category, condition } = req.query;
    const isAuthenticated = !!req.user;
    
    let query = `
      SELECT 
        i.id,
        i.item_name,
        i.description,
        i.quantity,
        i.item_condition,
        i.branch_id,
        i.category_id,
        b.name as branch_name,
        c.name as category_name,
        GROUP_CONCAT(img.image_path) as images
      FROM items i
      LEFT JOIN branches b ON i.branch_id = b.id
      LEFT JOIN categories c ON i.category_id = c.id
      LEFT JOIN item_images img ON i.id = img.item_id
      WHERE 1=1
    `;
    
    const params = [];
    
    if (q) {
      query += ` AND (i.item_name LIKE ? OR i.description LIKE ?)`;
      params.push(`%${q}%`, `%${q}%`);
    }
    
    if (branch) {
      query += ` AND i.branch_id = ?`;
      params.push(branch);
    }
    
    if (category) {
      query += ` AND i.category_id = ?`;
      params.push(category);
    }
    
    if (condition) {
      query += ` AND i.item_condition = ?`;
      params.push(condition);
    }
    
    query += ` GROUP BY i.id ORDER BY i.item_name LIMIT 100`;
    
    const [items] = await pool.query(query, params);
    
    // Format images and add stock status
    const formattedItems = items.map(item => ({
      ...item,
      images: item.images ? item.images.split(',').map(path => ({ path })) : [],
      stock_status: item.quantity === 0 ? 'critical' : 
                   item.quantity <= 5 ? 'low' : 'normal'
    }));

    res.json({
      success: true,
      authenticated: isAuthenticated,
      data: formattedItems
    });
  } catch (error) {
    console.error('Search items error:', error);
    res.status(500).json({ 
      success: false,
      message: error.message 
    });
  }
};