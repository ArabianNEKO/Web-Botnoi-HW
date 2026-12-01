// เอกสาร API แบบ OpenAPI 3.0 — ใช้แสดงในหน้า /api-docs.html และนำไปใช้กับ chatbot ได้
const bearer = [{ bearerAuth: [] }];

const err = (description) => ({
  description,
  content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
});

const json = (schema, example) => ({
  'application/json': { schema, ...(example !== undefined ? { example } : {}) },
});

const idParam = (name, desc) => ({
  name, in: 'path', required: true, description: desc, schema: { type: 'integer', example: 1 },
});

function buildSpec(baseUrl) {
  return {
    openapi: '3.0.3',
    info: {
      title: 'Mini Shop API',
      version: '1.0.0',
      description:
        'REST API ของร้านค้าออนไลน์ Mini Shop\n\n' +
        '**การยืนยันตัวตน:** เรียก `POST /api/auth/login` เพื่อรับ `token` แล้วแนบ header ' +
        '`Authorization: Bearer <token>` ในทุก API ที่มีรูปกุญแจ 🔒\n\n' +
        'ข้อมูลทั้งหมดรับ-ส่งเป็น JSON และเมื่อเกิดข้อผิดพลาดจะได้ `{ "error": "ข้อความ" }`',
    },
    servers: [{ url: baseUrl, description: 'เซิร์ฟเวอร์ปัจจุบัน' }],
    tags: [
      { name: 'Auth', description: 'สมัครสมาชิก / เข้าสู่ระบบ' },
      { name: 'Products', description: 'สินค้า' },
      { name: 'Orders', description: 'คำสั่งซื้อของลูกค้า' },
      { name: 'Admin', description: 'สำหรับแอดมินเท่านั้น' },
    ],
    components: {
      securitySchemes: {
        bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
      },
      schemas: {
        Error: {
          type: 'object',
          properties: { error: { type: 'string', example: 'ข้อความแจ้งข้อผิดพลาด' } },
        },
        User: {
          type: 'object',
          properties: {
            id: { type: 'integer', example: 2 },
            name: { type: 'string', example: 'สมชาย ใจดี' },
            email: { type: 'string', example: 'somchai@example.com' },
            role: { type: 'string', enum: ['customer', 'admin'], example: 'customer' },
          },
        },
        AuthResponse: {
          type: 'object',
          properties: {
            token: { type: 'string', example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...' },
            user: { $ref: '#/components/schemas/User' },
          },
        },
        Product: {
          type: 'object',
          properties: {
            id: { type: 'integer', example: 1 },
            name: { type: 'string', example: 'เสื้อยืดคอตตอน' },
            description: { type: 'string', example: 'เสื้อยืดผ้าคอตตอน 100% ใส่สบาย' },
            price: { type: 'number', example: 299 },
            stock: { type: 'integer', example: 50 },
            image_url: { type: 'string', example: 'https://picsum.photos/seed/tshirt/400/300' },
            created_at: { type: 'string', format: 'date-time' },
          },
        },
        ProductInput: {
          type: 'object',
          required: ['name', 'price', 'stock'],
          properties: {
            name: { type: 'string', example: 'หมวกแก๊ป' },
            description: { type: 'string', example: 'หมวกผ้าฝ้าย ปรับขนาดได้' },
            price: { type: 'number', example: 250 },
            stock: { type: 'integer', example: 20 },
            image_url: { type: 'string', example: 'https://picsum.photos/seed/cap/400/300' },
          },
        },
        OrderStatus: {
          type: 'string',
          enum: ['pending', 'paid', 'shipped', 'completed', 'cancelled'],
          description: 'pending=รอชำระเงิน, paid=ชำระแล้ว, shipped=จัดส่งแล้ว, completed=สำเร็จ, cancelled=ยกเลิก',
        },
        OrderItem: {
          type: 'object',
          properties: {
            product_id: { type: 'integer', nullable: true, example: 1 },
            product_name: { type: 'string', example: 'เสื้อยืดคอตตอน' },
            price: { type: 'number', example: 299 },
            quantity: { type: 'integer', example: 2 },
          },
        },
        Order: {
          type: 'object',
          properties: {
            id: { type: 'integer', example: 10 },
            user_id: { type: 'integer', example: 2 },
            total: { type: 'number', example: 598 },
            status: { $ref: '#/components/schemas/OrderStatus' },
            shipping_name: { type: 'string', example: 'สมชาย ใจดี' },
            shipping_phone: { type: 'string', example: '0812345678' },
            shipping_address: { type: 'string', example: '123 ถ.สุขุมวิท กรุงเทพฯ 10110' },
            created_at: { type: 'string', format: 'date-time' },
            customer_name: { type: 'string', example: 'สมชาย ใจดี' },
            customer_email: { type: 'string', example: 'somchai@example.com' },
            items: { type: 'array', items: { $ref: '#/components/schemas/OrderItem' } },
          },
        },
      },
    },
    paths: {
      // ---------- Auth ----------
      '/api/auth/register': {
        post: {
          tags: ['Auth'],
          summary: 'สมัครสมาชิก',
          requestBody: {
            required: true,
            content: json(
              {
                type: 'object',
                required: ['name', 'email', 'password'],
                properties: {
                  name: { type: 'string' },
                  email: { type: 'string', format: 'email' },
                  password: { type: 'string', minLength: 6 },
                },
              },
              { name: 'สมชาย ใจดี', email: 'somchai@example.com', password: '123456' }
            ),
          },
          responses: {
            201: { description: 'สมัครสำเร็จ', content: json({ $ref: '#/components/schemas/AuthResponse' }) },
            400: err('ข้อมูลไม่ครบหรือไม่ถูกต้อง'),
            409: err('อีเมลนี้ถูกใช้แล้ว'),
          },
        },
      },
      '/api/auth/login': {
        post: {
          tags: ['Auth'],
          summary: 'เข้าสู่ระบบ (รับ token)',
          requestBody: {
            required: true,
            content: json(
              {
                type: 'object',
                required: ['email', 'password'],
                properties: { email: { type: 'string' }, password: { type: 'string' } },
              },
              { email: 'admin@shop.com', password: 'admin123' }
            ),
          },
          responses: {
            200: { description: 'สำเร็จ', content: json({ $ref: '#/components/schemas/AuthResponse' }) },
            401: err('อีเมลหรือรหัสผ่านไม่ถูกต้อง'),
          },
        },
      },
      '/api/auth/me': {
        get: {
          tags: ['Auth'],
          summary: 'ข้อมูลผู้ใช้ที่ล็อกอินอยู่',
          security: bearer,
          responses: {
            200: { description: 'สำเร็จ', content: json({ $ref: '#/components/schemas/User' }) },
            401: err('ยังไม่ได้เข้าสู่ระบบ'),
          },
        },
      },

      // ---------- Products ----------
      '/api/products': {
        get: {
          tags: ['Products'],
          summary: 'รายการสินค้าทั้งหมด / ค้นหาสินค้า',
          parameters: [
            { name: 'q', in: 'query', required: false, description: 'คำค้นหา (ค้นจากชื่อและรายละเอียด)', schema: { type: 'string', example: 'เสื้อ' } },
          ],
          responses: {
            200: { description: 'สำเร็จ', content: json({ type: 'array', items: { $ref: '#/components/schemas/Product' } }) },
          },
        },
        post: {
          tags: ['Admin'],
          summary: 'เพิ่มสินค้าใหม่',
          security: bearer,
          requestBody: { required: true, content: json({ $ref: '#/components/schemas/ProductInput' }) },
          responses: {
            201: { description: 'เพิ่มแล้ว', content: json({ $ref: '#/components/schemas/Product' }) },
            400: err('ข้อมูลไม่ถูกต้อง'),
            401: err('ยังไม่ได้เข้าสู่ระบบ'),
            403: err('ไม่ใช่แอดมิน'),
          },
        },
      },
      '/api/products/{id}': {
        get: {
          tags: ['Products'],
          summary: 'ดูสินค้าชิ้นเดียว',
          parameters: [idParam('id', 'รหัสสินค้า')],
          responses: {
            200: { description: 'สำเร็จ', content: json({ $ref: '#/components/schemas/Product' }) },
            404: err('ไม่พบสินค้า'),
          },
        },
        put: {
          tags: ['Admin'],
          summary: 'แก้ไขสินค้า',
          security: bearer,
          parameters: [idParam('id', 'รหัสสินค้า')],
          requestBody: { required: true, content: json({ $ref: '#/components/schemas/ProductInput' }) },
          responses: {
            200: { description: 'แก้ไขแล้ว', content: json({ $ref: '#/components/schemas/Product' }) },
            400: err('ข้อมูลไม่ถูกต้อง'),
            403: err('ไม่ใช่แอดมิน'),
            404: err('ไม่พบสินค้า'),
          },
        },
        delete: {
          tags: ['Admin'],
          summary: 'ลบสินค้า',
          security: bearer,
          parameters: [idParam('id', 'รหัสสินค้า')],
          responses: {
            204: { description: 'ลบแล้ว' },
            403: err('ไม่ใช่แอดมิน'),
            404: err('ไม่พบสินค้า'),
          },
        },
      },

      // ---------- Orders ----------
      '/api/orders': {
        post: {
          tags: ['Orders'],
          summary: 'สั่งซื้อสินค้า',
          description: 'ระบบคำนวณราคาจากฐานข้อมูลและตัดสต็อกให้อัตโนมัติ',
          security: bearer,
          requestBody: {
            required: true,
            content: json(
              {
                type: 'object',
                required: ['items', 'shipping'],
                properties: {
                  items: {
                    type: 'array',
                    items: {
                      type: 'object',
                      required: ['productId', 'quantity'],
                      properties: { productId: { type: 'integer' }, quantity: { type: 'integer', minimum: 1 } },
                    },
                  },
                  shipping: {
                    type: 'object',
                    required: ['name', 'phone', 'address'],
                    properties: { name: { type: 'string' }, phone: { type: 'string' }, address: { type: 'string' } },
                  },
                },
              },
              {
                items: [{ productId: 1, quantity: 2 }, { productId: 3, quantity: 1 }],
                shipping: { name: 'สมชาย ใจดี', phone: '0812345678', address: '123 ถ.สุขุมวิท กรุงเทพฯ 10110' },
              }
            ),
          },
          responses: {
            201: {
              description: 'สั่งซื้อสำเร็จ',
              content: json({ type: 'object', properties: { id: { type: 'integer' }, total: { type: 'number' } } }, { id: 10, total: 757 }),
            },
            400: err('ตะกร้าว่าง / ข้อมูลไม่ครบ / สต็อกไม่พอ'),
            401: err('ยังไม่ได้เข้าสู่ระบบ'),
          },
        },
        get: {
          tags: ['Admin'],
          summary: 'คำสั่งซื้อทั้งหมด',
          security: bearer,
          responses: {
            200: { description: 'สำเร็จ', content: json({ type: 'array', items: { $ref: '#/components/schemas/Order' } }) },
            403: err('ไม่ใช่แอดมิน'),
          },
        },
      },
      '/api/orders/my': {
        get: {
          tags: ['Orders'],
          summary: 'คำสั่งซื้อของฉัน',
          security: bearer,
          responses: {
            200: { description: 'สำเร็จ', content: json({ type: 'array', items: { $ref: '#/components/schemas/Order' } }) },
            401: err('ยังไม่ได้เข้าสู่ระบบ'),
          },
        },
      },
      '/api/orders/stats': {
        get: {
          tags: ['Admin'],
          summary: 'สถิติภาพรวมร้าน',
          security: bearer,
          responses: {
            200: {
              description: 'สำเร็จ',
              content: json(
                {
                  type: 'object',
                  properties: {
                    products: { type: 'integer' }, customers: { type: 'integer' }, orders: { type: 'integer' },
                    pending: { type: 'integer' }, revenue: { type: 'number' },
                  },
                },
                { products: 6, customers: 12, orders: 30, pending: 4, revenue: 15890 }
              ),
            },
            403: err('ไม่ใช่แอดมิน'),
          },
        },
      },
      '/api/orders/{id}/status': {
        patch: {
          tags: ['Admin'],
          summary: 'เปลี่ยนสถานะคำสั่งซื้อ',
          description: 'ถ้าเปลี่ยนเป็น cancelled ระบบจะคืนสต็อกให้อัตโนมัติ และคำสั่งซื้อที่ยกเลิกแล้วเปลี่ยนสถานะไม่ได้',
          security: bearer,
          parameters: [idParam('id', 'เลขที่คำสั่งซื้อ')],
          requestBody: {
            required: true,
            content: json(
              { type: 'object', required: ['status'], properties: { status: { $ref: '#/components/schemas/OrderStatus' } } },
              { status: 'shipped' }
            ),
          },
          responses: {
            200: { description: 'อัปเดตแล้ว', content: json({ type: 'object', properties: { id: { type: 'integer' }, status: { $ref: '#/components/schemas/OrderStatus' } } }) },
            400: err('สถานะไม่ถูกต้อง'),
            403: err('ไม่ใช่แอดมิน'),
            404: err('ไม่พบคำสั่งซื้อ'),
          },
        },
      },
    },
  };
}

module.exports = { buildSpec };
