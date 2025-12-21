import { pool } from '../config/db.js';

class Image {
    static async upload(file, itemId = null, isPrimary = false) {
        const filename = `${Date.now()}-${file.originalname}`;
        const path = `/uploads/${filename}`;
        
        if (itemId) {
            const [result] = await pool.query(`
                INSERT INTO item_images (item_id, image_path, is_primary) 
                VALUES (?, ?, ?)
            `, [itemId, path, isPrimary]);
            
            return {
                id: result.insertId,
                path: path,
                is_primary: isPrimary
            };
        }
        
        return { path: path };
    }

    static async delete(imagePath) {
        const fs = await import('fs');
        const path = await import('path');
        const __dirname = path.resolve();
        
        const fullPath = path.join(__dirname, imagePath);
        
        if (fs.existsSync(fullPath)) {
            fs.unlinkSync(fullPath);
        }
        
        // Also remove from database if exists
        await pool.query('DELETE FROM item_images WHERE image_path = ?', [imagePath]);
        
        return true;
    }
}

export default Image;