import { pool } from '../config/db.js';

export class Branch {
    static async getAll() {
        const [rows] = await pool.query('SELECT * FROM branches ORDER BY name');
        return rows;
    }

    static async getById(id) {
        const [rows] = await pool.query('SELECT * FROM branches WHERE id = ?', [id]);
        return rows[0];
    }

    static async getCategories(branchId) {
        const [rows] = await pool.query(`
            SELECT c.*, 
                   COUNT(i.id) as item_count,
                   SUM(i.quantity) as total_quantity,
                   COUNT(CASE WHEN i.quantity <= 5 THEN 1 END) as low_stock_count
            FROM categories c
            LEFT JOIN items i ON c.id = i.category_id AND i.branch_id = ?
            GROUP BY c.id
            ORDER BY c.name
        `, [branchId]);
        return rows;
    }

    static async getBranchStats(branchId) {
        const [rows] = await pool.query(`
            SELECT 
                COUNT(DISTINCT i.id) as total_items,
                SUM(i.quantity) as total_quantity,
                COUNT(DISTINCT i.category_id) as categories_count,
                COUNT(CASE WHEN i.quantity <= 5 AND i.quantity > 0 THEN 1 END) as low_stock_items,
                COUNT(CASE WHEN i.condition = 'new' THEN 1 END) as new_items,
                MAX(i.last_updated) as last_updated
            FROM items i
            WHERE i.branch_id = ?
        `, [branchId]);
        
        return rows[0];
    }
}

// OR if you want named exports
export default {
    getAll: Branch.getAll,
    getById: Branch.getById,
    getCategories: Branch.getCategories,
    getBranchStats: Branch.getBranchStats
};