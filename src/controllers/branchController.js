import { pool } from '../config/db.js';

// Get all branches with detailed statistics
export const getAllBranches = async (req, res) => {
  try {
    const [branches] = await pool.query(`
      SELECT 
        b.*,
        COALESCE(COUNT(t.id), 0) as total_tasks,
        COALESCE(SUM(CASE WHEN t.status = 'pending' THEN 1 ELSE 0 END), 0) as pending_tasks,
        COALESCE(SUM(CASE WHEN t.status = 'in-progress' THEN 1 ELSE 0 END), 0) as progress_tasks,
        COALESCE(SUM(CASE WHEN t.status = 'completed' THEN 1 ELSE 0 END), 0) as completed_tasks,
        COALESCE(SUM(CASE WHEN t.deadline < CURDATE() AND t.status != 'completed' THEN 1 ELSE 0 END), 0) as overdue_tasks,
        u.name as manager_name
      FROM branches b
      LEFT JOIN tasks t ON b.id = t.branch_id
      LEFT JOIN users u ON b.manager_id = u.id
      GROUP BY b.id
      ORDER BY b.name
    `);

    // Format the response
    const formattedBranches = branches.map(branch => ({
      id: branch.id,
      name: branch.name,
      code: branch.code,
      color: branch.color,
      icon: branch.icon,
      description: branch.description,
      manager_name: branch.manager_name,
      tasks: branch.total_tasks,
      pending: branch.pending_tasks,
      progress: branch.progress_tasks,
      completed: branch.completed_tasks,
      overdue: branch.overdue_tasks,
      created_at: branch.created_at
    }));

    res.status(200).json({
      success: true,
      branches: formattedBranches,
      count: formattedBranches.length
    });
  } catch (error) {
    console.error('Error fetching branches:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch branches',
      error: error.message
    });
  }
};

// Get single branch by ID
export const getBranchById = async (req, res) => {
  try {
    const { id } = req.params;
    
    const [branches] = await pool.query(`
      SELECT 
        b.*,
        COALESCE(COUNT(t.id), 0) as total_tasks,
        COALESCE(SUM(CASE WHEN t.status = 'pending' THEN 1 ELSE 0 END), 0) as pending_tasks,
        COALESCE(SUM(CASE WHEN t.status = 'in-progress' THEN 1 ELSE 0 END), 0) as progress_tasks,
        COALESCE(SUM(CASE WHEN t.status = 'completed' THEN 1 ELSE 0 END), 0) as completed_tasks,
        u.name as manager_name
      FROM branches b
      LEFT JOIN tasks t ON b.id = t.branch_id
      LEFT JOIN users u ON b.manager_id = u.id
      WHERE b.id = ?
      GROUP BY b.id
    `, [id]);

    if (branches.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Branch not found'
      });
    }

    const branch = {
      ...branches[0],
      tasks: branches[0].total_tasks || 0,
      pending: branches[0].pending_tasks || 0,
      progress: branches[0].progress_tasks || 0,
      completed: branches[0].completed_tasks || 0
    };

    res.status(200).json({
      success: true,
      branch
    });
  } catch (error) {
    console.error('Error fetching branch:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch branch'
    });
  }
};

// Create new branch (Admin only)
export const createBranch = async (req, res) => {
  try {
    const { name, code, color, icon, description, manager_id } = req.body;
    
    if (!name) {
      return res.status(400).json({
        success: false,
        message: 'Branch name is required'
      });
    }

    // Set default values
    const branchColor = color || '#4F46E5';
    const branchIcon = icon || '🏢';
    
    const [result] = await pool.query(
      `INSERT INTO branches (name, code, color, icon, description, manager_id) 
       VALUES (?, ?, ?, ?, ?, ?)`,
      [name, code, branchColor, branchIcon, description, manager_id]
    );

    // Get the created branch
    const [branches] = await pool.query('SELECT * FROM branches WHERE id = ?', [result.insertId]);

    res.status(201).json({
      success: true,
      message: 'Branch created successfully',
      branch: branches[0]
    });
  } catch (error) {
    console.error('Error creating branch:', error);
    
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(400).json({
        success: false,
        message: 'Branch name already exists'
      });
    }

    res.status(500).json({
      success: false,
      message: 'Failed to create branch',
      error: error.message
    });
  }
};

// Update branch
export const updateBranch = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, code, color, icon, description, manager_id } = req.body;
    
    const [result] = await pool.query(
      `UPDATE branches 
       SET name = ?, code = ?, color = ?, icon = ?, description = ?, manager_id = ?
       WHERE id = ?`,
      [name, code, color, icon, description, manager_id, id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: 'Branch not found'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Branch updated successfully'
    });
  } catch (error) {
    console.error('Error updating branch:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update branch'
    });
  }
};

// Delete branch
export const deleteBranch = async (req, res) => {
  try {
    const { id } = req.params;
    
    const [result] = await pool.query('DELETE FROM branches WHERE id = ?', [id]);

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: 'Branch not found'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Branch deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting branch:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete branch'
    });
  }
};

// Get branch statistics
export const getBranchStats = async (req, res) => {
  try {
    const { id } = req.params;
    
    const [stats] = await pool.query(`
      SELECT 
        b.*,
        COALESCE(COUNT(t.id), 0) as total_tasks,
        COALESCE(SUM(CASE WHEN t.status = 'pending' THEN 1 ELSE 0 END), 0) as pending_tasks,
        COALESCE(SUM(CASE WHEN t.status = 'in-progress' THEN 1 ELSE 0 END), 0) as progress_tasks,
        COALESCE(SUM(CASE WHEN t.status = 'completed' THEN 1 ELSE 0 END), 0) as completed_tasks,
        COALESCE(SUM(CASE WHEN t.priority = 'high' THEN 1 ELSE 0 END), 0) as high_priority,
        COALESCE(SUM(CASE WHEN t.priority = 'medium' THEN 1 ELSE 0 END), 0) as medium_priority,
        COALESCE(SUM(CASE WHEN t.priority = 'low' THEN 1 ELSE 0 END), 0) as low_priority,
        COALESCE(SUM(CASE WHEN t.deadline < CURDATE() AND t.status != 'completed' THEN 1 ELSE 0 END), 0) as overdue_tasks,
        COALESCE(AVG(CASE WHEN t.status = 'completed' THEN 1 ELSE 0 END) * 100, 0) as completion_rate
      FROM branches b
      LEFT JOIN tasks t ON b.id = t.branch_id
      WHERE b.id = ?
      GROUP BY b.id
    `, [id]);

    if (stats.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Branch not found'
      });
    }

    res.status(200).json({
      success: true,
      stats: stats[0]
    });
  } catch (error) {
    console.error('Error fetching branch stats:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch branch statistics'
    });
  }
};

// Get tasks for a specific branch
export const getBranchTasks = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, priority } = req.query;
    
    let query = `
      SELECT 
        t.*,
        b.name as branch_name,
        b.color as branch_color,
        b.icon as branch_icon,
        au.name as assign_to_name,
        ab.name as assign_by_name,
        au.email as assign_to_email,
        DATEDIFF(t.deadline, CURDATE()) as days_left
      FROM tasks t
      LEFT JOIN branches b ON t.branch_id = b.id
      LEFT JOIN users au ON t.assigned_to = au.id
      LEFT JOIN users ab ON t.assigned_by = ab.id
      WHERE t.branch_id = ?
    `;
    
    const params = [id];
    
    if (status) {
      query += ' AND t.status = ?';
      params.push(status);
    }
    
    if (priority) {
      query += ' AND t.priority = ?';
      params.push(priority);
    }
    
    query += ' ORDER BY t.priority DESC, t.deadline ASC';
    
    const [tasks] = await pool.query(query, params);

    res.status(200).json({
      success: true,
      tasks: tasks.map(task => ({
        ...task,
        is_overdue: task.days_left < 0,
        is_urgent: task.days_left >= 0 && task.days_left <= 2
      })),
      count: tasks.length
    });
  } catch (error) {
    console.error('Error fetching branch tasks:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch branch tasks'
    });
  }
};

// Export all functions
export default {
  getAllBranches,
  getBranchById,
  createBranch,
  updateBranch,
  deleteBranch,
  getBranchStats,
  getBranchTasks
};