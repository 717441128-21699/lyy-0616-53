import db from './db';
import bcrypt from 'bcryptjs';

export function initDatabase() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('hq', 'store')),
      store_id INTEGER,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (store_id) REFERENCES stores(id)
    );

    CREATE TABLE IF NOT EXISTS stores (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      address TEXT NOT NULL,
      business_hours TEXT,
      manager_name TEXT,
      manager_phone TEXT,
      region TEXT,
      status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending', 'active', 'rejected', 'closed')),
      apply_reason TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      approved_at DATETIME
    );

    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      category TEXT,
      base_price DECIMAL(10,2) NOT NULL,
      unit TEXT,
      description TEXT,
      max_discount_rate DECIMAL(3,2) DEFAULT 0.2,
      status TEXT DEFAULT 'active' CHECK(status IN ('active', 'inactive')),
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS store_products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      store_id INTEGER NOT NULL,
      product_id INTEGER NOT NULL,
      custom_price DECIMAL(10,2),
      discount_active INTEGER DEFAULT 0,
      FOREIGN KEY (store_id) REFERENCES stores(id),
      FOREIGN KEY (product_id) REFERENCES products(id),
      UNIQUE(store_id, product_id)
    );

    CREATE TABLE IF NOT EXISTS inventory (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      store_id INTEGER NOT NULL,
      product_id INTEGER NOT NULL,
      quantity INTEGER NOT NULL DEFAULT 0,
      warning_threshold INTEGER DEFAULT 10,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (store_id) REFERENCES stores(id),
      FOREIGN KEY (product_id) REFERENCES products(id),
      UNIQUE(store_id, product_id)
    );

    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      store_id INTEGER NOT NULL,
      order_no TEXT UNIQUE NOT NULL,
      customer_phone TEXT,
      total_amount DECIMAL(10,2) NOT NULL,
      status TEXT DEFAULT 'completed' CHECK(status IN ('pending', 'completed', 'cancelled')),
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (store_id) REFERENCES stores(id)
    );

    CREATE TABLE IF NOT EXISTS order_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER NOT NULL,
      product_id INTEGER NOT NULL,
      product_name TEXT NOT NULL,
      quantity INTEGER NOT NULL,
      unit_price DECIMAL(10,2) NOT NULL,
      subtotal DECIMAL(10,2) NOT NULL,
      FOREIGN KEY (order_id) REFERENCES orders(id),
      FOREIGN KEY (product_id) REFERENCES products(id)
    );

    CREATE TABLE IF NOT EXISTS transfer_requests (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      from_store_id INTEGER NOT NULL,
      to_store_id INTEGER,
      product_id INTEGER NOT NULL,
      quantity INTEGER NOT NULL,
      reason TEXT,
      status TEXT DEFAULT 'pending' CHECK(status IN ('pending', 'approved', 'rejected', 'completed')),
      approver_id INTEGER,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      approved_at DATETIME,
      completed_at DATETIME,
      FOREIGN KEY (from_store_id) REFERENCES stores(id),
      FOREIGN KEY (to_store_id) REFERENCES stores(id),
      FOREIGN KEY (product_id) REFERENCES products(id)
    );

    CREATE TABLE IF NOT EXISTS transfer_records (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      request_id INTEGER NOT NULL,
      from_store_id INTEGER NOT NULL,
      to_store_id INTEGER NOT NULL,
      product_id INTEGER NOT NULL,
      quantity INTEGER NOT NULL,
      operator_id INTEGER,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (request_id) REFERENCES transfer_requests(id)
    );

    CREATE TABLE IF NOT EXISTS announcements (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      content TEXT NOT NULL,
      target_type TEXT NOT NULL CHECK(target_type IN ('all', 'specified')),
      created_by INTEGER NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (created_by) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS announcement_targets (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      announcement_id INTEGER NOT NULL,
      store_id INTEGER NOT NULL,
      is_read INTEGER DEFAULT 0,
      read_at DATETIME,
      FOREIGN KEY (announcement_id) REFERENCES announcements(id),
      FOREIGN KEY (store_id) REFERENCES stores(id),
      UNIQUE(announcement_id, store_id)
    );
  `);

  const userCount = db.prepare('SELECT COUNT(*) as count FROM users').get() as { count: number };
  if (userCount.count === 0) {
    const hashedPassword = bcrypt.hashSync('admin123', 10);
    db.prepare('INSERT INTO users (username, password, role) VALUES (?, ?, ?)').run('admin', hashedPassword, 'hq');
    console.log('默认总部管理员已创建: admin / admin123');
  }

  const productCount = db.prepare('SELECT COUNT(*) as count FROM products').get() as { count: number };
  if (productCount.count === 0) {
    const insertProduct = db.prepare('INSERT INTO products (name, category, base_price, unit, description, max_discount_rate) VALUES (?, ?, ?, ?, ?, ?)');
    const products = [
      ['经典美式咖啡', '咖啡', 22.00, '杯', '醇厚经典美式', 0.2],
      ['拿铁咖啡', '咖啡', 28.00, '杯', '丝滑拿铁', 0.2],
      ['卡布奇诺', '咖啡', 28.00, '杯', '绵密奶泡卡布奇诺', 0.2],
      ['焦糖玛奇朵', '咖啡', 32.00, '杯', '香甜焦糖玛奇朵', 0.15],
      ['抹茶拿铁', '茶饮', 30.00, '杯', '日式抹茶拿铁', 0.2],
      ['芝士蛋糕', '甜点', 35.00, '块', '浓郁芝士蛋糕', 0.1],
      ['提拉米苏', '甜点', 38.00, '块', '意式经典提拉米苏', 0.1],
      ['可颂面包', '烘焙', 15.00, '个', '酥脆法式可颂', 0.25],
    ];
    const tx = db.transaction(() => {
      for (const p of products) {
        insertProduct.run(...p);
      }
    });
    tx();
    console.log('示例商品已创建');
  }

  const storeCount = db.prepare('SELECT COUNT(*) as count FROM stores').get() as { count: number };
  if (storeCount.count === 0) {
    const insertStore = db.prepare('INSERT INTO stores (name, address, business_hours, manager_name, manager_phone, region, status, approved_at) VALUES (?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)');
    const insertUser = db.prepare('INSERT INTO users (username, password, role, store_id) VALUES (?, ?, ?, ?)');
    const insertStoreProduct = db.prepare('INSERT OR IGNORE INTO store_products (store_id, product_id) VALUES (?, ?)');
    const insertInventory = db.prepare('INSERT OR IGNORE INTO inventory (store_id, product_id, quantity, warning_threshold) VALUES (?, ?, ?, ?)');
    
    const stores = [
      ['旗舰店', '北京市朝阳区建国路88号', '08:00-22:00', '张经理', '13800138001', '华北'],
      ['中关村店', '北京市海淀区中关村大街1号', '07:30-22:30', '李店长', '13800138002', '华北'],
      ['陆家嘴店', '上海市浦东新区陆家嘴环路1000号', '07:00-23:00', '王主管', '13800138003', '华东'],
      ['天河城店', '广州市天河区天河路208号', '08:00-22:30', '陈店长', '13800138004', '华南'],
    ];

    const tx = db.transaction(() => {
      const hashedPassword = bcrypt.hashSync('store123', 10);
      stores.forEach((s, idx) => {
        const result = insertStore.run(s[0], s[1], s[2], s[3], s[4], s[5], 'active');
        const storeId = result.lastInsertRowid as number;
        insertUser.run(`store${idx + 1}`, hashedPassword, 'store', storeId);
        
        for (let pid = 1; pid <= 8; pid++) {
          insertStoreProduct.run(storeId, pid);
          insertInventory.run(storeId, pid, Math.floor(Math.random() * 80) + 20, 15);
        }
      });
    });
    tx();
    console.log('示例门店已创建，门店账号: store1/store123, store2/store123, store3/store123, store4/store123');

    const insertOrder = db.prepare('INSERT INTO orders (store_id, order_no, customer_phone, total_amount, status, created_at) VALUES (?, ?, ?, ?, ?, ?)');
    const insertOrderItem = db.prepare('INSERT INTO order_items (order_id, product_id, product_name, quantity, unit_price, subtotal) VALUES (?, ?, ?, ?, ?, ?)');
    const productNames = ['经典美式咖啡', '拿铁咖啡', '卡布奇诺', '焦糖玛奇朵', '抹茶拿铁', '芝士蛋糕', '提拉米苏', '可颂面包'];
    const productPrices = [22.00, 28.00, 28.00, 32.00, 30.00, 35.00, 38.00, 15.00];

    const orderTx = db.transaction(() => {
      for (let i = 0; i < 120; i++) {
        const storeId = (i % 4) + 1;
        const date = new Date();
        date.setDate(date.getDate() - Math.floor(Math.random() * 30));
        const itemCount = Math.floor(Math.random() * 3) + 1;
        let total = 0;
        const items: Array<{productId: number, qty: number, price: number}> = [];
        
        for (let j = 0; j < itemCount; j++) {
          const pIdx = Math.floor(Math.random() * 8);
          const qty = Math.floor(Math.random() * 2) + 1;
          const price = productPrices[pIdx];
          items.push({ productId: pIdx + 1, qty, price });
          total += qty * price;
        }

        const orderNo = `ORD${storeId}${date.getFullYear()}${String(date.getMonth() + 1).padStart(2, '0')}${String(date.getDate()).padStart(2, '0')}${String(i).padStart(4, '0')}`;
        const orderResult = insertOrder.run(
          storeId,
          orderNo,
          `138${String(Math.floor(Math.random() * 100000000)).padStart(8, '0')}`,
          total,
          'completed',
          date.toISOString()
        );
        const orderId = orderResult.lastInsertRowid as number;
        
        items.forEach(item => {
          insertOrderItem.run(orderId, item.productId, productNames[item.productId - 1], item.qty, item.price, item.qty * item.price);
        });
      }
    });
    orderTx();
    console.log('示例订单数据已生成');

    const insertAnnouncement = db.prepare('INSERT INTO announcements (title, content, target_type, created_by) VALUES (?, ?, ?, ?)');
    const insertTarget = db.prepare('INSERT INTO announcement_targets (announcement_id, store_id) VALUES (?, ?)');
    const annTx = db.transaction(() => {
      const result = insertAnnouncement.run(
        '系统上线通知',
        '欢迎使用多门店连锁品牌管理系统，请各门店管理员熟悉系统操作。如有问题请联系总部。',
        'all',
        1
      );
      const annId = result.lastInsertRowid as number;
      for (let sid = 1; sid <= 4; sid++) {
        insertTarget.run(annId, sid);
      }
    });
    annTx();
    console.log('示例公告已创建');
  }
}
