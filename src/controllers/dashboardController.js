import { pool } from '../config/db.js';

export const getDashboardStats = async (req, res) => {
  if (!req.user) {
    return res.status(401).json({ 
      success: false,
      message: 'Authentication required' 
    });
  }
  
  try {
    // Get user-specific stats
    const userId = req.user.id;
    const userType = req.user.userType;
    
    let stats = {};
    
    if (userType === 'admin') {
      // Admin sees everything
      const [[totalItems]] = await pool.query('SELECT COUNT(*) as count FROM items');
      const [[todayItems]] = await pool.query(
        'SELECT COUNT(*) as count FROM items WHERE DATE(created_at) = CURDATE()'
      );
      const [[totalQuantity]] = await pool.query('SELECT SUM(quantity) as total FROM items');
      const [[lowStock]] = await pool.query(
        'SELECT COUNT(*) as count FROM items WHERE quantity <= 5 AND quantity > 0'
      );
      const [[outOfStock]] = await pool.query(
        'SELECT COUNT(*) as count FROM items WHERE quantity = 0'
      );
      const [[totalUsers]] = await pool.query('SELECT COUNT(*) as count FROM users');
      const [[totalBranches]] = await pool.query('SELECT COUNT(*) as count FROM branches');
      
      stats = {
        total_items: totalItems.count,
        items_today: todayItems.count,
        total_quantity: totalQuantity.total || 0,
        low_stock: lowStock.count,
        out_of_stock: outOfStock.count,
        total_users: totalUsers.count,
        total_branches: totalBranches.count
      };
    } else {
      // Regular user sees their contributions
      const [[userItems]] = await pool.query(
        'SELECT COUNT(*) as count FROM items WHERE added_by = ?',
        [userId]
      );
      const [[userTodayItems]] = await pool.query(
        'SELECT COUNT(*) as count FROM items WHERE added_by = ? AND DATE(created_at) = CURDATE()',
        [userId]
      );
      const [[userTotalQuantity]] = await pool.query(
        'SELECT SUM(quantity) as total FROM items WHERE added_by = ?',
        [userId]
      );
      
      stats = {
        my_items: userItems.count,
        my_items_today: userTodayItems.count,
        my_total_quantity: userTotalQuantity.total || 0
      };
    }
    
    // Recent activities based on user type
    let recentActivities = [];
    
    if (userType === 'admin') {
      const [activities] = await pool.query(`
        (SELECT 
          'item_added' as type,
          CONCAT('New item: ', item_name) as title,
          created_at as time,
          CONCAT('Added by: ', u.name) as details,
          i.id as item_id
        FROM items i
        LEFT JOIN users u ON i.added_by = u.id
        ORDER BY created_at DESC
        LIMIT 5)
        UNION ALL
        (SELECT 
          'low_stock' as type,
          CONCAT('Low stock: ', item_name) as title,
          last_updated as time,
          CONCAT('Quantity: ', quantity) as details,
          id as item_id
        FROM items
        WHERE quantity <= 5 AND quantity > 0
        ORDER BY last_updated DESC
        LIMIT 5)
        ORDER BY time DESC
        LIMIT 10
      `);
      recentActivities = activities;
    } else {
      const [activities] = await pool.query(`
        SELECT 
          'item_added' as type,
          CONCAT('You added: ', item_name) as title,
          created_at as time,
          CONCAT('Quantity: ', quantity) as details,
          id as item_id
        FROM items
        WHERE added_by = ?
        ORDER BY created_at DESC
        LIMIT 10
      `, [userId]);
      recentActivities = activities;
    }
    
    // Branch distribution (for admin)
    let branchDistribution = [];
    if (userType === 'admin') {
      const [distribution] = await pool.query(`
        SELECT 
          b.name, 
          COUNT(i.id) as item_count, 
          SUM(i.quantity) as total_quantity
        FROM branches b
        LEFT JOIN items i ON b.id = i.branch_id
        GROUP BY b.id
        ORDER BY item_count DESC
      `);
      branchDistribution = distribution;
    }
    
    res.json({
      success: true,
      data: {
        stats,
        recent_activities: recentActivities,
        ...(userType === 'admin' && { branch_distribution: branchDistribution })
      }
    });
  } catch (error) {
    console.error('Dashboard stats error:', error);
    res.status(500).json({ 
      success: false,
      message: error.message 
    });
  }
};