-- 1. Show every customer and how many orders they've placed,
--    including customers with zero orders.
SELECT customers.id, customers.name, COUNT(orders.id) AS order_count
FROM customers
LEFT JOIN orders ON orders.customer_id = customers.id
GROUP BY customers.id, customers.name
ORDER BY order_count DESC;

-- 2. List all categories and the number of products in each,
--    including categories with no products.
SELECT categories.id, categories.name, COUNT(products.id) AS product_count
FROM categories
LEFT JOIN products ON products.category_id = categories.id
GROUP BY categories.id, categories.name
ORDER BY product_count DESC;

-- 3. Find every product that has never appeared in an order.
SELECT products.*
FROM products
LEFT JOIN order_items ON order_items.product_id = products.id
WHERE order_items.id IS NULL;

-- 4. Find every customer who has never placed an order.
SELECT customers.*
FROM customers
LEFT JOIN orders ON orders.customer_id = customers.id
WHERE orders.id IS NULL;
