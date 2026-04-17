import { NextRequest, NextResponse } from "next/server";
import connectDb from "@/lib/db";
import Order from "@/models/order.model";

export async function GET(request: NextRequest) {
  try {
    await connectDb();
    
    // Fetch all orders with populated vendor and product data
    const orders = await Order.find()
      .populate("productVendor")
      .populate("products.product")
      .sort({ createdAt: -1 })
      .lean();

    // Format data for PDF
    const orderData = orders.map((order: any) => ({
      orderId: String(order._id).slice(-8),
      buyerName: order.address?.name || "N/A",
      buyerPhone: order.address?.phone || "N/A",
      buyerEmail: order.address?.email || "N/A",
      buyerAddress: `${order.address?.street}, ${order.address?.city}, ${order.address?.state} - ${order.address?.zipCode}` || "N/A",
      vendorName: order.productVendor?.shopName || "N/A",
      vendorEmail: order.productVendor?.email || "N/A",
      products: order.products.map((p: any) => ({
        title: p.product?.title || "N/A",
        quantity: p.quantity,
        price: p.price,
        total: (p.price || 0) * (p.quantity || 0),
      })) || [],
      totalAmount: order.totalAmount,
      paymentMethod: order.paymentMethod?.toUpperCase() || "N/A",
      isPaid: order.isPaid ? "Paid" : "Pending",
      orderStatus: order.orderStatus || "Pending",
      createdAt: new Date(order.createdAt).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      }),
    }));

    return NextResponse.json({
      success: true,
      data: orderData,
      count: orderData.length,
    });
  } catch (error) {
    console.error("Error fetching orders for PDF:", error);
    return NextResponse.json(
      { success: false, error: "Failed to fetch orders" },
      { status: 500 }
    );
  }
}
