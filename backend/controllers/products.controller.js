const db = require('../config/database');

class ProductsController {
  /**
   * Get all active products with their variants
   */
  async getAllProducts(req, res) {
    try {
      const query = `
        SELECT 
          p.*,
          COALESCE(
            json_agg(
              json_build_object(
                'id', pv.id,
                'size', pv.size,
                'price', pv.price,
                'stock_quantity', pv.stock_quantity,
                'sku', pv.sku
              ) ORDER BY pv.price
            ) FILTER (WHERE pv.id IS NOT NULL),
            '[]'
          ) as variants
        FROM products p
        LEFT JOIN product_variants pv ON p.id = pv.product_id
        WHERE p.is_active = true
        GROUP BY p.id
        ORDER BY p.created_at DESC
      `;

      const result = await db.query(query);
      
      res.json({
        success: true,
        data: result.rows,
      });
    } catch (error) {
      console.error('Get products error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch products',
      });
    }
  }

  /**
   * Get single product by slug with variants
   */
  async getProductBySlug(req, res) {
    try {
      const { slug } = req.params;

      const query = `
        SELECT 
          p.*,
          COALESCE(
            json_agg(
              json_build_object(
                'id', pv.id,
                'size', pv.size,
                'price', pv.price,
                'stock_quantity', pv.stock_quantity,
                'sku', pv.sku
              ) ORDER BY pv.price
            ) FILTER (WHERE pv.id IS NOT NULL),
            '[]'
          ) as variants
        FROM products p
        LEFT JOIN product_variants pv ON p.id = pv.product_id
        WHERE p.slug = $1 AND p.is_active = true
        GROUP BY p.id
      `;

      const result = await db.query(query, [slug]);

      if (result.rows.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'Product not found',
        });
      }

      res.json({
        success: true,
        data: result.rows[0],
      });
    } catch (error) {
      console.error('Get product error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch product',
      });
    }
  }

  /**
   * Check stock availability for variants
   */
  async checkStock(req, res) {
    try {
      const { items } = req.body; // Array of { variantId, quantity }

      if (!items || !Array.isArray(items)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid request format',
        });
      }

      const stockChecks = await Promise.all(
        items.map(async (item) => {
          const result = await db.query(
            'SELECT id, size, stock_quantity FROM product_variants WHERE id = $1',
            [item.variantId]
          );

          if (result.rows.length === 0) {
            return {
              variantId: item.variantId,
              available: false,
              message: 'Variant not found',
            };
          }

          const variant = result.rows[0];
          const available = variant.stock_quantity >= item.quantity;

          return {
            variantId: item.variantId,
            requestedQuantity: item.quantity,
            availableQuantity: variant.stock_quantity,
            available,
            message: available ? 'In stock' : 'Insufficient stock',
          };
        })
      );

      const allAvailable = stockChecks.every((check) => check.available);

      res.json({
        success: true,
        allAvailable,
        items: stockChecks,
      });
    } catch (error) {
      console.error('Stock check error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to check stock',
      });
    }
  }

  /**
   * Admin: Create new product
   */
  async createProduct(req, res) {
    try {
      const {
        name,
        slug,
        description,
        image_url,
        base_price,
        category,
        benefits,
        origin,
        variants,
      } = req.body;

      await db.transaction(async (client) => {
        // Create product
        const productResult = await client.query(
          `INSERT INTO products 
           (name, slug, description, image_url, base_price, category, benefits, origin)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
           RETURNING *`,
          [name, slug, description, image_url, base_price, category, benefits, origin]
        );

        const product = productResult.rows[0];

        // Create variants
        if (variants && variants.length > 0) {
          for (const variant of variants) {
            await client.query(
              `INSERT INTO product_variants (product_id, size, price, stock_quantity, sku)
               VALUES ($1, $2, $3, $4, $5)`,
              [product.id, variant.size, variant.price, variant.stock_quantity, variant.sku]
            );
          }
        }

        res.status(201).json({
          success: true,
          message: 'Product created successfully',
          data: product,
        });
      });
    } catch (error) {
      console.error('Create product error:', error);
      res.status(500).json({
        success: false,
        message: error.code === '23505' ? 'Product slug already exists' : 'Failed to create product',
      });
    }
  }

  /**
   * Admin: Update product stock
   */
  async updateStock(req, res) {
    try {
      const { variantId } = req.params;
      const { quantity, operation } = req.body; // operation: 'add' or 'set'

      let query;
      if (operation === 'add') {
        query = `UPDATE product_variants 
                 SET stock_quantity = stock_quantity + $1 
                 WHERE id = $2 
                 RETURNING *`;
      } else {
        query = `UPDATE product_variants 
                 SET stock_quantity = $1 
                 WHERE id = $2 
                 RETURNING *`;
      }

      const result = await db.query(query, [quantity, variantId]);

      if (result.rows.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'Variant not found',
        });
      }

      res.json({
        success: true,
        message: 'Stock updated successfully',
        data: result.rows[0],
      });
    } catch (error) {
      console.error('Update stock error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to update stock',
      });
    }
  }
}

module.exports = new ProductsController();
