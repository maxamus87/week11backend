-- 1. Get a combined unique list of all product names
--    across both current and old products
SELECT name FROM products
UNION
SELECT name FROM old_products;

-- 2. Get a combined list including duplicates
--    and add a column that labels which table each row came from
SELECT name, 'products' AS source FROM products
UNION ALL
SELECT name, 'old_products' AS source FROM old_products;

-- 3. How many total unique product names exist across both tables?
--    (Hint: wrap a UNION in a subquery and COUNT)
SELECT COUNT(*) AS unique_product_count
FROM (
SELECT name FROM products
UNION
SELECT name FROM old_products
) AS combined_names;

-----------------------------Second Exercise-------------------------------
-- 1. Show every order with the customer name, order status,
--    and total order value (unit_price * quantity summed)
--    Order by total value descending
SELECT orders.id AS order_id, customers.name AS customer, orders.status,
SUM(order_items.unit_price * order_items.quantity) AS total_value
FROM orders
JOIN customers ON customers.id = orders.customer_id
JOIN order_items ON order_items.order_id = orders.id
GROUP BY orders.id, customers.name, orders.status
ORDER BY total_value DESC;

-- 2. List every product with its category name and price
--    Only show products that are in stock (stock_quantity > 0)
--    Order by category name then price ascending
SELECT products.name AS product, categories.name AS category, products.price
FROM products
JOIN categories ON categories.id = products.category_id
WHERE stock_quantity > 0
ORDER BY category, products.price ASC;

-- 3. Find all customers who have placed at least one delivered order
--    Show their name and email — no duplicates
SELECT DISTINCT customers.name, customers.email
FROM customers
JOIN orders ON orders.customer_id = customers.id
WHERE orders.status = 'delivered';

-- 4. Show the total amount spent per customer
--    Include their name, email, and total spent
--    Only show customers who have spent more than $100
SELECT customers.name, customers.email,
       SUM(order_items.unit_price * order_items.quantity) AS total_spent
FROM customers
JOIN orders ON orders.customer_id = customers.id
JOIN order_items ON order_items.order_id = orders.id
GROUP BY customers.name, customers.email
HAVING SUM(order_items.unit_price * order_items.quantity) > 100;

-- 5. Using UNION — create a single list of all product names
--    labeled by whether they are 'Expensive' (over $100)
--    or 'Affordable' ($100 or under)
--    Each row should show: product name, price, and the label
SELECT name, price, 'Expensive' AS label
FROM products
WHERE price > 100
UNION ALL
SELECT name, price, 'Affordable' AS label
FROM products
WHERE price <= 100;