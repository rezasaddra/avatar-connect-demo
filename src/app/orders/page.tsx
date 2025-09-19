'use client';
import React, { useEffect, useState } from 'react';

export default function OrdersPage({ hideAvatarPlayground }: { hideAvatarPlayground?: boolean }) {
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchOrders() {
      try {
        const res = await fetch('/api/orders');
        const data = await res.json();
        if (data.orders) {
          setOrders(data.orders);
        } else {
          setOrders([]);
        }
      } catch (err) {
        setError('Failed to load orders.');
      } finally {
        setLoading(false);
      }
    }
    fetchOrders();
  }, []);

  if (loading) {
    return (
      <div className="w-full max-w-4xl mx-auto p-6 space-y-6">
        <h1 className="text-3xl font-bold">Order Frontend</h1>
        <p className="text-lg text-zinc-500">Loading orders...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="w-full max-w-4xl mx-auto p-6 space-y-6">
        <div className="text-center space-y-4">
          <h1 className="text-3xl font-bold">Order Frontend</h1>
          <p className="text-sm text-muted-foreground">View all customer orders and their details.</p>
        </div>
        <p className="text-lg text-red-500">{error}</p>
      </div>
    );
  }

  if (!orders || orders.length === 0) {
    return (
      <div className="w-full max-w-4xl mx-auto p-6 space-y-6">
        <div className="text-center space-y-4">
          <h1 className="text-3xl font-bold">Order Frontend</h1>
          <p className="text-sm text-muted-foreground">View all customer orders and their details.</p>
        </div>
        <p className="text-lg text-zinc-500 text-center">No orders found.</p>
      </div>
    );
  }

  // Group orders by date (YYYY-MM-DD)
  const grouped = orders.reduce((acc: Record<string, any[]>, order: any) => {
    const date = new Date(order.createdAt).toLocaleDateString();
    if (!acc[date]) acc[date] = [];
    acc[date].push(order);
    return acc;
  }, {});

  // Sort dates chronologically (latest first)
  const sortedDates = Object.keys(grouped).sort((a, b) => new Date(b).getTime() - new Date(a).getTime());

  // Helper to get bg color based on status
  const getStatusStyles = (status: string) => {
    switch (status?.toLowerCase()) {
      case 'ready':
        return 'bg-green-100 border-green-400 dark:bg-green-900 dark:border-green-700';
      case 'in progress':
        return 'bg-yellow-100 border-yellow-400 dark:bg-yellow-900 dark:border-yellow-700';
      case 'cancelled':
        return 'bg-rose-100 border-rose-400 dark:bg-rose-900 dark:border-rose-700';
      case 'completed':
        return 'bg-blue-100 border-blue-400 dark:bg-blue-900 dark:border-blue-700';
      default:
        return 'bg-zinc-100 border-zinc-200 dark:bg-zinc-900 dark:border-zinc-800';
    }
  };

  // Helper to get status badge color
  const getStatusBadge = (status: string) => {
    switch (status?.toLowerCase()) {
      case 'ready':
        return (
          <span className="inline-block px-2 py-0.5 rounded bg-green-500 text-white text-xs">Ready</span>
        );
      case 'in progress':
        return (
          <span className="inline-block px-2 py-0.5 rounded bg-yellow-500 text-white text-xs">
            In Progress
          </span>
        );
      case 'cancelled':
        return (
          <span className="inline-block px-2 py-0.5 rounded bg-rose-500 text-white text-xs">Cancelled</span>
        );
      case 'completed':
        return (
          <span className="inline-block px-2 py-0.5 rounded bg-blue-500 text-white text-xs">Completed</span>
        );
      default:
        return (
          <span className="inline-block px-2 py-0.5 rounded bg-zinc-400 text-white text-xs">{status}</span>
        );
    }
  };

  // Determine next status for the order
  const getNextStatus = (status: string) => {
    switch (status?.toLowerCase()) {
      case 'pending':
        return 'in progress';
      case 'in progress':
        return 'ready';
      case 'ready':
        return 'completed';
      default:
        return null;
    }
  };

  // Handle status update click
  const handleStatusUpdate = async (orderId: string, newStatus: string) => {
    try {
      const res = await fetch('/api/orders', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderId, status: newStatus }),
      });
      if (res.ok) {
        setOrders((prev) =>
          prev.map((order) => (order.orderId === orderId ? { ...order, status: newStatus } : order)),
        );
      }
    } catch (err) {
      // Optionally handle error
    }
  };

  return (
    <div className="w-full mx-auto p-6 space-y-6">
      <div className="text-center space-y-4">
        <h1 className="text-3xl font-bold">Order Frontend</h1>
        <p className="text-sm text-muted-foreground">View all customer orders and their details.</p>
      </div>
      {sortedDates.map((date) => {
        // Always display 'Ready' orders first for each date
        const readyOrders = grouped[date].filter((o) => o.status?.toLowerCase() === 'ready');
        const otherOrders = grouped[date].filter((o) => o.status?.toLowerCase() !== 'ready');
        const displayOrders = [...readyOrders, ...otherOrders];
        // Format date as dd-MMM-YYYY, day
        const d = new Date(date);
        const day = d.toLocaleDateString(undefined, { weekday: 'long' });
        const month = d.toLocaleDateString(undefined, { month: 'short' });
        const formatted = `${String(d.getDate()).padStart(2, '0')}-${month}-${d.getFullYear()}, ${day}`;
        return (
          <div key={date} className="mb-10">
            <h3 className="text-lg font-semibold mb-4">{formatted}</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-6">
              {displayOrders.map((order) => (
                <div
                  key={order.orderId}
                  className={`rounded-lg shadow p-4 border ${getStatusStyles(order.status)}`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <div className="font-semibold">Order ID: {order.orderId}</div>
                    {getStatusBadge(order.status)}
                  </div>
                  <div className="text-sm text-zinc-500 mb-2">
                    {new Date(order.createdAt).toLocaleTimeString()}
                  </div>
                  <div className="mb-2">
                    Customer: <span className="font-medium">{order.customerName}</span>
                  </div>
                  <div className="mb-2">
                    Status: <span className="font-medium">{order.status}</span>
                  </div>
                  <div className="mb-2">
                    Items:
                    <ul className="list-disc ml-5">
                      {order.items?.map((item: any, idx: number) => (
                        <li key={idx}>
                          {item.quantity || 1}x {item.itemType} ({item.size}, {item.milk}, {item.syrup})
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="text-xs text-zinc-400">
                    Placed: {new Date(order.createdAt).toLocaleString()}
                  </div>
                  {/* Status Action Buttons */}
                  {order.status?.toLowerCase() === 'preparing' && (
                    <button
                      className="mt-4 w-full px-4 py-2 rounded bg-green-600 hover:bg-green-700 text-white font-semibold transition-colors duration-150"
                      onClick={() => handleStatusUpdate(order.orderId, 'ready')}
                    >
                      Mark as Ready
                    </button>
                  )}
                  {order.status?.toLowerCase() === 'ready' && (
                    <button
                      className="mt-4 w-full px-4 py-2 rounded bg-blue-600 hover:bg-blue-700 text-white font-semibold transition-colors duration-150"
                      onClick={() => handleStatusUpdate(order.orderId, 'completed')}
                    >
                      Mark as Completed
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}
