import { pool } from '../config/db.js';

// Get all tasks with filters
export const getAllTasks = async (req, res) => {
  try {
    const { branch_id, status, priority, assignee_id } = req.query;
    const userId = req.user?.id;
    
    let query = `
      SELECT 
        t.*,
        b.name as branch_name,
        b.color as branch_color,
        b.icon as branch_icon,
        au.name as assign_to_name,
        ab.name as assign_by_name,
        au.email as assign_to_email
      FROM tasks t
      LEFT JOIN branches b ON t.branch_id = b.id
      LEFT JOIN users au ON t.assigned_to = au.id
      LEFT JOIN users ab ON t.assigned_by = ab.id
      WHERE 1=1
    `;
    
    const params = [];
    
    if (branch_id) {
      query += ' AND t.branch_id = ?';
      params.push(branch_id);
    }
    
    if (status) {
      query += ' AND t.status = ?';
      params.push(status);
    }
    
    if (priority) {
      query += ' AND t.priority = ?';
      params.push(priority);
    }
    
    if (assignee_id) {
      query += ' AND t.assigned_to = ?';
      params.push(assignee_id);
    }
    
    // If user is not admin, only show their assigned tasks
    if (req.user?.userType !== 'admin') {
      query += ' AND (t.assigned_to = ? OR t.assigned_by = ?)';
      params.push(userId, userId);
    }
    
    query += ' ORDER BY t.deadline ASC, t.priority DESC, t.created_at DESC';
    
    const [tasks] = await pool.query(query, params);
    
    // Calculate days left for each task
    const tasksWithDeadlineInfo = tasks.map(task => {
      const deadlineDate = new Date(task.deadline);
      const today = new Date();
      const diffTime = deadlineDate - today;
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      
      return {
        ...task,
        days_left: diffDays,
        is_overdue: diffDays < 0,
        is_urgent: diffDays <= 2 && diffDays >= 0
      };
    });
    
    res.status(200).json({
      success: true,
      tasks: tasksWithDeadlineInfo
    });
  } catch (error) {
    console.error('Error fetching tasks:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch tasks'
    });
  }
};

// Get single task by ID
export const getTaskById = async (req, res) => {
  try {
    const { id } = req.params;
    
    const [tasks] = await pool.query(`
      SELECT 
        t.*,
        b.name as branch_name,
        b.color as branch_color,
        au.name as assign_to_name,
        ab.name as assign_by_name,
        au.email as assign_to_email
      FROM tasks t
      LEFT JOIN branches b ON t.branch_id = b.id
      LEFT JOIN users au ON t.assigned_to = au.id
      LEFT JOIN users ab ON t.assigned_by = ab.id
      WHERE t.id = ?
    `, [id]);

    if (tasks.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Task not found'
      });
    }
    
    const task = tasks[0];
    
    // Get comments for this task
    const [comments] = await pool.query(`
      SELECT 
        tc.*,
        u.name as user_name,
        u.email as user_email
      FROM task_comments tc
      LEFT JOIN users u ON tc.user_id = u.id
      WHERE tc.task_id = ?
      ORDER BY tc.created_at DESC
    `, [id]);

    res.status(200).json({
      success: true,
      task: {
        ...task,
        comments
      }
    });
  } catch (error) {
    console.error('Error fetching task:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch task'
    });
  }
};

// Create new task
export const createTask = async (req, res) => {
  try {
    const { 
      title, 
      description, 
      branch_id, 
      assigned_to, 
      priority, 
      deadline 
    } = req.body;
    
    const assigned_by = req.user.id;
    
    if (!title || !branch_id || !assigned_to || !deadline) {
      return res.status(400).json({
        success: false,
        message: 'Title, branch, assignee, and deadline are required'
      });
    }
    
    // Verify branch exists
    const [branches] = await pool.query('SELECT id FROM branches WHERE id = ?', [branch_id]);
    if (branches.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Branch not found'
      });
    }
    
    // Verify assignee exists
    const [assignees] = await pool.query('SELECT id FROM users WHERE id = ?', [assigned_to]);
    if (assignees.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Assignee not found'
      });
    }
    
    const [result] = await pool.query(
      `INSERT INTO tasks 
       (title, description, branch_id, assigned_to, assigned_by, priority, deadline, status) 
       VALUES (?, ?, ?, ?, ?, ?, ?, 'pending')`,
      [title, description, branch_id, assigned_to, assigned_by, priority, deadline]
    );
    
    // Get the created task with full details
    const [tasks] = await pool.query(`
      SELECT 
        t.*,
        b.name as branch_name,
        b.color as branch_color,
        au.name as assign_to_name,
        ab.name as assign_by_name
      FROM tasks t
      LEFT JOIN branches b ON t.branch_id = b.id
      LEFT JOIN users au ON t.assigned_to = au.id
      LEFT JOIN users ab ON t.assigned_by = ab.id
      WHERE t.id = ?
    `, [result.insertId]);
    
    res.status(201).json({
      success: true,
      message: 'Task created successfully',
      task: tasks[0]
    });
  } catch (error) {
    console.error('Error creating task:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create task'
    });
  }
};

// Update task
export const updateTask = async (req, res) => {
  try {
    const { id } = req.params;
    const updates = req.body;
    
    // Check if task exists and user has permission
    const [existingTasks] = await pool.query('SELECT * FROM tasks WHERE id = ?', [id]);
    
    if (existingTasks.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Task not found'
      });
    }
    
    const task = existingTasks[0];
    
    // Check permissions (only admin, assigner, or assignee can update)
    const userId = req.user.id;
    const isAdmin = req.user.userType === 'admin';
    const isAssigner = task.assigned_by === userId;
    const isAssignee = task.assigned_to === userId;
    
    if (!isAdmin && !isAssigner && !isAssignee) {
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to update this task'
      });
    }
    
    // Prepare update fields
    const updateFields = [];
    const updateValues = [];
    
    if (updates.title !== undefined) {
      updateFields.push('title = ?');
      updateValues.push(updates.title);
    }
    
    if (updates.description !== undefined) {
      updateFields.push('description = ?');
      updateValues.push(updates.description);
    }
    
    if (updates.status !== undefined) {
      updateFields.push('status = ?');
      updateValues.push(updates.status);
      
      // If status changed to completed, set completed_at
      if (updates.status === 'completed' && task.status !== 'completed') {
        updateFields.push('completed_at = CURRENT_TIMESTAMP');
      }
    }
    
    if (updates.priority !== undefined) {
      updateFields.push('priority = ?');
      updateValues.push(updates.priority);
    }
    
    if (updates.deadline !== undefined) {
      updateFields.push('deadline = ?');
      updateValues.push(updates.deadline);
    }
    
    if (updateFields.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No updates provided'
      });
    }
    
    // Add task ID to values
    updateValues.push(id);
    
    const query = `UPDATE tasks SET ${updateFields.join(', ')} WHERE id = ?`;
    
    await pool.query(query, updateValues);
    
    // Get updated task
    const [updatedTasks] = await pool.query(`
      SELECT 
        t.*,
        b.name as branch_name,
        b.color as branch_color,
        au.name as assign_to_name,
        ab.name as assign_by_name
      FROM tasks t
      LEFT JOIN branches b ON t.branch_id = b.id
      LEFT JOIN users au ON t.assigned_to = au.id
      LEFT JOIN users ab ON t.assigned_by = ab.id
      WHERE t.id = ?
    `, [id]);
    
    res.status(200).json({
      success: true,
      message: 'Task updated successfully',
      task: updatedTasks[0]
    });
  } catch (error) {
    console.error('Error updating task:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update task'
    });
  }
};

// Delete task
export const deleteTask = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    
    // Check if task exists
    const [tasks] = await pool.query('SELECT * FROM tasks WHERE id = ?', [id]);
    
    if (tasks.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Task not found'
      });
    }
    
    const task = tasks[0];
    
    // Check permissions (only admin or assigner can delete)
    const isAdmin = req.user.userType === 'admin';
    const isAssigner = task.assigned_by === userId;
    
    if (!isAdmin && !isAssigner) {
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to delete this task'
      });
    }
    
    await pool.query('DELETE FROM tasks WHERE id = ?', [id]);
    
    res.status(200).json({
      success: true,
      message: 'Task deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting task:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete task'
    });
  }
};

// Add comment to task
export const addComment = async (req, res) => {
  try {
    const { id } = req.params;
    const { comment } = req.body;
    const userId = req.user.id;
    
    if (!comment || comment.trim() === '') {
      return res.status(400).json({
        success: false,
        message: 'Comment cannot be empty'
      });
    }
    
    // Check if task exists
    const [tasks] = await pool.query('SELECT id FROM tasks WHERE id = ?', [id]);
    if (tasks.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Task not found'
      });
    }
    
    const [result] = await pool.query(
      'INSERT INTO task_comments (task_id, user_id, comment) VALUES (?, ?, ?)',
      [id, userId, comment.trim()]
    );
    
    // Get the created comment with user details
    const [comments] = await pool.query(`
      SELECT 
        tc.*,
        u.name as user_name,
        u.email as user_email
      FROM task_comments tc
      LEFT JOIN users u ON tc.user_id = u.id
      WHERE tc.id = ?
    `, [result.insertId]);
    
    res.status(201).json({
      success: true,
      message: 'Comment added successfully',
      comment: comments[0]
    });
  } catch (error) {
    console.error('Error adding comment:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to add comment'
    });
  }
};

// Get task statistics
export const getTaskStats = async (req, res) => {
  try {
    const userId = req.user.id;
    const isAdmin = req.user.userType === 'admin';
    
    let query = `
      SELECT 
        COUNT(*) as total_tasks,
        SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) as pending_tasks,
        SUM(CASE WHEN status = 'in-progress' THEN 1 ELSE 0 END) as in_progress_tasks,
        SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) as completed_tasks,
        SUM(CASE WHEN priority = 'high' THEN 1 ELSE 0 END) as high_priority_tasks,
        SUM(CASE WHEN priority = 'medium' THEN 1 ELSE 0 END) as medium_priority_tasks,
        SUM(CASE WHEN priority = 'low' THEN 1 ELSE 0 END) as low_priority_tasks,
        SUM(CASE WHEN deadline < CURDATE() AND status != 'completed' THEN 1 ELSE 0 END) as overdue_tasks
      FROM tasks
    `;
    
    const params = [];
    
    if (!isAdmin) {
      query += ' WHERE assigned_to = ?';
      params.push(userId);
    }
    
    const [stats] = await pool.query(query, params);
    
    // Get branch-wise stats
    const [branchStats] = await pool.query(`
      SELECT 
        b.id,
        b.name,
        b.color,
        b.icon,
        COUNT(t.id) as total_tasks,
        SUM(CASE WHEN t.status = 'pending' THEN 1 ELSE 0 END) as pending_tasks,
        SUM(CASE WHEN t.status = 'completed' THEN 1 ELSE 0 END) as completed_tasks
      FROM branches b
      LEFT JOIN tasks t ON b.id = t.branch_id
      GROUP BY b.id
      ORDER BY b.name
    `);
    
    res.status(200).json({
      success: true,
      stats: {
        ...stats[0],
        completion_rate: stats[0].total_tasks > 0 
          ? Math.round((stats[0].completed_tasks / stats[0].total_tasks) * 100) 
          : 0
      },
      branchStats
    });
  } catch (error) {
    console.error('Error fetching task stats:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch task statistics'
    });
  }
};

// Get dashboard statistics
export const getDashboardStats = async (req, res) => {
  try {
    const userId = req.user.id;
    const userType = req.user.userType;
    
    // Base queries for different user types
    let taskQuery = `
      SELECT 
        COUNT(*) as total_tasks,
        SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) as pending_tasks,
        SUM(CASE WHEN status = 'in-progress' THEN 1 ELSE 0 END) as progress_tasks,
        SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) as completed_tasks,
        SUM(CASE WHEN priority = 'high' THEN 1 ELSE 0 END) as high_priority,
        SUM(CASE WHEN priority = 'medium' THEN 1 ELSE 0 END) as medium_priority,
        SUM(CASE WHEN priority = 'low' THEN 1 ELSE 0 END) as low_priority,
        SUM(CASE WHEN deadline < CURDATE() AND status != 'completed' THEN 1 ELSE 0 END) as overdue_tasks
      FROM tasks
    `;
    
    let myTasksQuery = `
      SELECT COUNT(*) as my_tasks
      FROM tasks
      WHERE assigned_to = ?
    `;
    
    const taskParams = [];
    const myTasksParams = [userId];
    
    if (userType !== 'admin') {
      taskQuery += ' WHERE assigned_to = ?';
      taskParams.push(userId);
    }
    
    const [stats] = await pool.query(taskQuery, taskParams);
    const [myTasks] = await pool.query(myTasksQuery, myTasksParams);
    
    // Get recent tasks
    let recentTasksQuery = `
      SELECT 
        t.id,
        t.title,
        t.status,
        t.priority,
        t.deadline,
        b.name as branch_name,
        b.color as branch_color,
        au.name as assign_to_name
      FROM tasks t
      LEFT JOIN branches b ON t.branch_id = b.id
      LEFT JOIN users au ON t.assigned_to = au.id
    `;
    
    const recentTasksParams = [];
    
    if (userType !== 'admin') {
      recentTasksQuery += ' WHERE t.assigned_to = ?';
      recentTasksParams.push(userId);
    }
    
    recentTasksQuery += ' ORDER BY t.created_at DESC LIMIT 5';
    
    const [recentTasks] = await pool.query(recentTasksQuery, recentTasksParams);
    
    res.status(200).json({
      success: true,
      stats: {
        ...stats[0],
        my_tasks: myTasks[0]?.my_tasks || 0,
        completion_rate: stats[0].total_tasks > 0 
          ? Math.round((stats[0].completed_tasks / stats[0].total_tasks) * 100) 
          : 0
      },
      recentTasks: recentTasks.map(task => ({
        ...task,
        days_left: Math.ceil((new Date(task.deadline) - new Date()) / (1000 * 60 * 60 * 24))
      }))
    });
  } catch (error) {
    console.error('Error fetching dashboard stats:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch dashboard statistics'
    });
  }
};

// Update task status in bulk
export const updateTaskStatusBulk = async (req, res) => {
  try {
    const { task_ids, status } = req.body;
    const userId = req.user.id;
    const userType = req.user.userType;
    
    if (!task_ids || !Array.isArray(task_ids) || task_ids.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Task IDs array is required'
      });
    }
    
    if (!['pending', 'in-progress', 'completed'].includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid status value'
      });
    }
    
    // Check permissions for each task
    const placeholders = task_ids.map(() => '?').join(',');
    const [tasks] = await pool.query(
      `SELECT id, assigned_to, assigned_by FROM tasks WHERE id IN (${placeholders})`,
      task_ids
    );
    
    // Verify user has permission to update all tasks
    if (userType !== 'admin') {
      const unauthorizedTasks = tasks.filter(task => 
        task.assigned_to !== userId && task.assigned_by !== userId
      );
      
      if (unauthorizedTasks.length > 0) {
        return res.status(403).json({
          success: false,
          message: 'You do not have permission to update some tasks'
        });
      }
    }
    
    // Update tasks
    const updateQuery = `
      UPDATE tasks 
      SET status = ?, 
          updated_at = CURRENT_TIMESTAMP,
          ${status === 'completed' ? 'completed_at = CURRENT_TIMESTAMP,' : ''}
          updated_by = ?
      WHERE id IN (${placeholders})
    `;
    
    const updateParams = [status, userId, ...task_ids];
    
    const [result] = await pool.query(updateQuery, updateParams);
    
    res.status(200).json({
      success: true,
      message: `${result.affectedRows} task(s) updated successfully`,
      updated_count: result.affectedRows
    });
  } catch (error) {
    console.error('Error updating task status in bulk:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update tasks'
    });
  }
};

// Get task activity log
export const getTaskActivity = async (req, res) => {
  try {
    const { id } = req.params;
    
    // Get task details
    const [tasks] = await pool.query(`
      SELECT * FROM tasks WHERE id = ?
    `, [id]);
    
    if (tasks.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Task not found'
      });
    }
    
    // Get comments
    const [comments] = await pool.query(`
      SELECT 
        tc.*,
        u.name as user_name,
        u.email as user_email
      FROM task_comments tc
      LEFT JOIN users u ON tc.user_id = u.id
      WHERE tc.task_id = ?
      ORDER BY tc.created_at DESC
    `, [id]);
    
    // Get status change history (you might want to create a separate table for this)
    const [statusHistory] = await pool.query(`
      SELECT 
        'created' as action,
        assigned_by as user_id,
        created_at as timestamp,
        'Task created' as description
      FROM tasks 
      WHERE id = ?
      
      UNION ALL
      
      SELECT 
        'status_changed' as action,
        updated_by as user_id,
        updated_at as timestamp,
        CONCAT('Status changed to ', status) as description
      FROM tasks 
      WHERE id = ? AND updated_at != created_at
      
      ORDER BY timestamp DESC
    `, [id, id]);
    
    // Combine activities
    const activities = [
      ...comments.map(comment => ({
        type: 'comment',
        user_id: comment.user_id,
        user_name: comment.user_name,
        timestamp: comment.created_at,
        content: comment.comment,
        icon: '💬'
      })),
      ...statusHistory.map(history => ({
        type: 'action',
        user_id: history.user_id,
        timestamp: history.timestamp,
        content: history.description,
        icon: history.action === 'created' ? '📝' : '🔄'
      }))
    ].sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
    
    res.status(200).json({
      success: true,
      activities,
      total_comments: comments.length
    });
  } catch (error) {
    console.error('Error fetching task activity:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch task activity'
    });
  }
};

// Export all functions
export default {
  getAllTasks,
  getTaskById,
  createTask,
  updateTask,
  deleteTask,
  addComment,
  getTaskStats,
  getDashboardStats,
  updateTaskStatusBulk,
  getTaskActivity
};