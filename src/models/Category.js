import { pool } from '../config/db.js';

export class Category {
    static async getAll() {
        const [rows] = await pool.query('SELECT * FROM categories ORDER BY name');
        return rows;
    }

    static async getById(id) {
        const [rows] = await pool.query('SELECT * FROM categories WHERE id = ?', [id]);
        return rows[0];
    }

    static async getItems(branchId, categoryId, search = '', condition = '') {
        let query = `
            SELECT i.*, 
                   COUNT(img.id) as image_count,
                   u.full_name as added_by_name,
                   CASE 
                       WHEN i.quantity = 0 THEN 'critical'
                       WHEN i.quantity <= 5 THEN 'low'
                       ELSE 'normal'
                   END as stock_status
            FROM items i
            LEFT JOIN item_images img ON i.id = img.item_id
            LEFT JOIN users u ON i.added_by = u.id
            WHERE i.branch_id = ? AND i.category_id = ?
        `;
        
        const params = [branchId, categoryId];
        
        if (search) {
            query += ` AND (i.item_name LIKE ? OR i.description LIKE ?)`;
            params.push(`%${search}%`, `%${search}%`);
        }
        
        if (condition) {
            query += ` AND i.condition = ?`;
            params.push(condition);
        }
        
        query += ` GROUP BY i.id ORDER BY i.last_updated DESC`;
        
        const [rows] = await pool.query(query, params);
        return rows;
    }

    static async getCategoryStats(branchId, categoryId) {
        const [rows] = await pool.query(`
            SELECT 
                COUNT(*) as total_items,
                SUM(quantity) as total_quantity,
                SUM(CASE WHEN quantity = 0 THEN 1 ELSE 0 END) as out_of_stock,
                SUM(CASE WHEN quantity <= 5 AND quantity > 0 THEN 1 ELSE 0 END) as low_stock,
                COUNT(CASE WHEN condition = 'new' THEN 1 END) as new_items,
                AVG(quantity) as avg_quantity
            FROM items 
            WHERE branch_id = ? AND category_id = ?
        `, [branchId, categoryId]);
        
        return rows[0];
    }
}

// OR if you want named exports
export default {
    getAll: Category.getAll,
    getById: Category.getById,
    getItems: Category.getItems,
    getCategoryStats: Category.getCategoryStats
};