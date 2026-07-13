import { PrismaClient } from "./generated/prisma/index.js"
const prisma = new PrismaClient();

async function main() {
    // Query 1 -- SELECT * FROM products WHERE stock_quantity < 30 ORDER BY stock_quantity ASC;
    const lowStock = await prisma.products.findMany({
        where: {
            stock_quantity: { lt: 30 }
        },
        orderBy: {
            stock_quantity: "asc"
        }
    })
    console.log("Low stock products:", lowStock)

    // Query 2 -- SELECT * FROM orders WHERE status = 'delivered' ORDER BY order_date DESC;
    const deliveredOrders = await prisma.orders.findMany({
        where: {
            status: "delivered"
        },
        orderBy: {
            order_date: "desc"
        }
    })
    console.log("Delivered orders:", deliveredOrders)

    // Query 3 -- products with category name (INNER JOIN products/categories)
    const productsWithCategoryName = await prisma.products.findMany({
        select: {
            name: true,
            price: true,
            categories: {
                select: { name: true }
            }
        }
    })
    console.log("Products with category name:", productsWithCategoryName)
}

main().catch(console.error).finally(() => prisma.$disconnect())
