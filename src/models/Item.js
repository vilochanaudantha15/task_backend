import { pool } from '../config/db.js';

class Item {

    static async create(itemData, userId) {
        const connection = await pool.getConnection();
        try {
            await connection.beginTransaction();

            const [result] = await connection.query(
                `
                INSERT INTO items 
                (branch_id, category_id, item_name, description, quantity, item_condition, added_by) 
                VALUES (?, ?, ?, ?, ?, ?, ?)
                `,
                [
                    itemData.branch_id,
                    itemData.category_id,
                    itemData.item_name,
                    itemData.description,
                    itemData.quantity,
                    itemData.item_condition,
                    userId
                ]
            );

            const itemId = result.insertId;

            // Insert images
            if (itemData.images?.length) {
                for (const image of itemData.images) {
                    await connection.query(
                        `
                        INSERT INTO item_images (item_id, image_path, is_primary) 
                        VALUES (?, ?, ?)
                        `,
                        [itemId, image.path, image.is_primary || false]
                    );
                }
            }

            await connection.commit();

            return await this.getById(itemId);

        } catch (error) {
            await connection.rollback();
            throw error;
        } finally {
            connection.release();
        }
    }

    static async update(itemId, itemData) {
        const connection = await pool.getConnection();
        try {
            await connection.beginTransaction();

            await connection.query(
                `
                UPDATE items 
                SET item_name = ?, 
                    description = ?, 
                    quantity = ?, 
                    item_condition = ?
                WHERE id = ?
                `,
                [
                    itemData.item_name,
                    itemData.description,
                    itemData.quantity,
                    itemData.item_condition,
                    itemId
                ]
            );

            await connection.commit();
            return await this.getById(itemId);

        } catch (error) {
            await connection.rollback();
            throw error;
        } finally {
            connection.release();
        }
    }

    static async getById(itemId) {
        const [rows] = await pool.query(
            `
            SELECT 
                i.*,
                GROUP_CONCAT(img.image_path) AS images,
                u.full_name AS added_by_name,
                b.name AS branch_name,
                c.name AS category_name
            FROM items i
            LEFT JOIN item_images img ON i.id = img.item_id
            LEFT JOIN users u ON i.added_by = u.id
            LEFT JOIN branches b ON i.branch_id = b.id
            LEFT JOIN categories c ON i.category_id = c.id
            WHERE i.id = ?
            GROUP BY i.id
            `,
            [itemId]
        );

        return rows[0];
    }

    static async delete(itemId) {
        const [result] = await pool.query(
            'DELETE FROM items WHERE id = ?',
            [itemId]
        );
        return result.affectedRows > 0;
    }

    static async getImages(itemId) {
        const [rows] = await pool.query(
            `
            SELECT * 
            FROM item_images 
            WHERE item_id = ? 
            ORDER BY is_primary DESC
            `,
            [itemId]
        );
        return rows;
    }

    static async addImage(itemId, imagePath, isPrimary = false) {
        const [result] = await pool.query(
            `
            INSERT INTO item_images (item_id, image_path, is_primary) 
            VALUES (?, ?, ?)
            `,
            [itemId, imagePath, isPrimary]
        );
        return result.insertId;
    }

    static async removeImage(imageId) {
        const [result] = await pool.query(
            'DELETE FROM item_images WHERE id = ?',
            [imageId]
        );
        return result.affectedRows > 0;
    }
}

export default Item;
