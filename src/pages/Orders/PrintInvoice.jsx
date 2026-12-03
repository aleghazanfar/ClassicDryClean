import { useEffect, useState } from "react";
import { ArrowLeftOutlined, PrinterOutlined, ReloadOutlined } from "@ant-design/icons";
import {
  Alert,
  Button,
  Card,
  Descriptions,
  Table,
  Tag,
  Typography,
} from "antd";
import axios from "axios";
import dayjs from "dayjs";
import { useLocation, useNavigate } from "react-router-dom";
import "./Orders.css";

const { Text, Title } = Typography;
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;

const getValue = (object, ...keys) => {
  for (const key of keys) {
    if (object?.[key] !== null && object?.[key] !== undefined) {
      return object[key];
    }
  }
  return undefined;
};

const formatDate = (value) => {
  if (!value) return "-";
  const date = dayjs(value);
  return date.isValid() ? date.format("DD MMM YYYY") : value;
};

const toAmount = (value) => {
  const amount = Number(value);
  return Number.isFinite(amount) ? amount : 0;
};

const formatAmount = (value) =>
  `Rs. ${toAmount(value).toLocaleString("en-PK", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

const getItemAmount = (item) => {
  const amount = getValue(item, "amount", "Amount");
  if (amount !== undefined) return toAmount(amount);

  return (
    toAmount(getValue(item, "quantity", "Quantity")) *
    toAmount(getValue(item, "unitPrice", "UnitPrice"))
  );
};

const normalizeItems = (responseData) => {
  const payload = responseData?.data ?? responseData;
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.items)) return payload.items;
  if (Array.isArray(payload?.Items)) return payload.Items;

  if (
    payload &&
    typeof payload === "object" &&
    ("article" in payload || "Article" in payload)
  ) {
    return [payload];
  }

  throw new Error("The order items API returned an invalid response.");
};

const getErrorMessage = (error) => {
  if (!axios.isAxiosError(error)) return error.message;
  return (
    error.response?.data?.message ||
    error.response?.data?.title ||
    "Unable to load invoice items. Please try again."
  );
};

const PrintInvoice = () => {
  const navigate = useNavigate();
  const { state } = useLocation();
  const order = state?.order;
  const orderId = getValue(order, "id", "Id");
  const hasOrderId =
    orderId !== null && orderId !== undefined && String(orderId).length > 0;
  const [reloadCount, setReloadCount] = useState(0);
  const [itemsState, setItemsState] = useState({
    orderId: null,
    items: [],
    loading: true,
    error: null,
  });

  useEffect(() => {
    if (!hasOrderId) return undefined;

    const controller = new AbortController();
    const endpoint = new URL(
      `Order/GetOrderById/${encodeURIComponent(orderId)}`,
      API_BASE_URL,
    ).toString();

    const loadOrderItems = async () => {
      try {
        const response = await axios.get(endpoint, {
          signal: controller.signal,
        });
        const items = normalizeItems(response.data);
        setItemsState({
          orderId,
          items,
          loading: false,
          error: null,
        });
      } catch (error) {
        if (controller.signal.aborted) return;
        console.error("Error loading invoice items:", error);
        setItemsState({
          orderId,
          items: [],
          loading: false,
          error: getErrorMessage(error),
        });
      }
    };

    loadOrderItems();
    return () => controller.abort();
  }, [hasOrderId, orderId, reloadCount]);

  if (!order || !hasOrderId) {
    return (
      <div className="invoice-page">
        <Alert
          showIcon
          type="warning"
          message="Invoice unavailable"
          description="Open an invoice from the orders list to view and print it."
          action={
            <Button onClick={() => navigate("/listOrder")}>
              Back to orders
            </Button>
          }
        />
      </div>
    );
  }

  const isCurrentOrder = itemsState.orderId === orderId;
  const orderItems = isCurrentOrder ? itemsState.items : [];
  const loading = !isCurrentOrder || itemsState.loading;
  const error = isCurrentOrder ? itemsState.error : null;
  const invoiceNo =
    getValue(order, "invoiceNo", "InvoiceNo") ?? orderId;

  const itemSubtotal = orderItems.reduce(
    (total, item) => total + getItemAmount(item),
    0,
  );
  const subtotal =
    getValue(order, "subTotal", "SubTotal", "subtotal", "Subtotal") ??
    itemSubtotal;
  const discount = getValue(order, "discount", "Discount") ?? 0;
  const grandTotal =
    getValue(order, "grandTotal", "GrandTotal", "totalAmount", "TotalAmount") ??
    Math.max(0, toAmount(subtotal) - toAmount(discount));
  const advanceAmount =
    getValue(
      order,
      "advanceAmount",
      "AdvanceAmount",
      "advancePayment",
      "AdvancePayment",
    ) ?? 0;
  const balance =
    getValue(
      order,
      "balance",
      "Balance",
      "balanceDue",
      "BalanceDue",
      "balanceAmount",
      "BalanceAmount",
    ) ?? Math.max(0, toAmount(grandTotal) - toAmount(advanceAmount));

  const itemColumns = [
    {
      title: "Category",
      key: "category",
      render: (_, item) => getValue(item, "category", "Category") ?? "-",
    },
    {
      title: "Item",
      key: "article",
      render: (_, item) => getValue(item, "article", "Article") ?? "-",
    },
    {
      title: "Service",
      key: "service",
      render: (_, item) => getValue(item, "service", "Service") ?? "-",
    },
    {
      title: "Unit",
      key: "unit",
      render: (_, item) => getValue(item, "unit", "Unit") ?? "-",
    },
    {
      title: "Qty",
      key: "quantity",
      align: "right",
      render: (_, item) => getValue(item, "quantity", "Quantity") ?? "-",
    },
    {
      title: "Unit price",
      key: "unitPrice",
      align: "right",
      render: (_, item) =>
        formatAmount(getValue(item, "unitPrice", "UnitPrice")),
    },
    {
      title: "Amount",
      key: "amount",
      align: "right",
      render: (_, item) => formatAmount(getItemAmount(item)),
    },
  ];

  return (
    <div className="invoice-page">
      <div className="invoice-actions">
        <Button
          icon={<ArrowLeftOutlined />}
          onClick={() => navigate("/listOrder")}
        >
          Back to orders
        </Button>
        <Button
          type="primary"
          icon={<PrinterOutlined />}
          onClick={() => window.print()}
        >
          Print invoice
        </Button>
      </div>

      <Card className="invoice-card">
        <header className="invoice-heading">
          <div className="invoice-brand">
            <Text className="invoice-brand-mark">CDC</Text>
            <div>
              <Title level={3}>Class Dry Clean</Title>
              <Text type="secondary">Garment care, handled with care</Text>
            </div>
          </div>
          <div className="invoice-number">
            <Text className="invoice-eyebrow">CUSTOMER INVOICE</Text>
            <Title level={3}>#{invoiceNo}</Title>
            <Tag color="blue">Order #{orderId}</Tag>
          </div>
        </header>

        <Descriptions
          className="invoice-customer"
          column={{ xs: 1, sm: 2 }}
          size="small"
        >
          <Descriptions.Item label="Billed to">
            <Text strong>
              {getValue(order, "customerName", "CustomerName") ?? "-"}
            </Text>
          </Descriptions.Item>
          <Descriptions.Item label="Contact">
            {getValue(
              order,
              "whatsAppNumber",
              "WhatsAppNumber",
              "phoneNumber",
              "PhoneNumber",
            ) ?? "-"}
          </Descriptions.Item>
          <Descriptions.Item label="Order date">
            {formatDate(
              getValue(
                order,
                "orderDate",
                "OrderDate",
                "receiveDate",
                "ReceiveDate",
              ),
            )}
          </Descriptions.Item>
          <Descriptions.Item label="Delivery date">
            {formatDate(getValue(order, "deliveryDate", "DeliveryDate"))}
          </Descriptions.Item>
        </Descriptions>

        {error && (
          <Alert
            className="invoice-error"
            showIcon
            type="error"
            message="Could not load invoice items"
            description={error}
            action={
              <Button
                size="small"
                icon={<ReloadOutlined />}
                onClick={() => {
                  setItemsState({
                    orderId,
                    items: [],
                    loading: true,
                    error: null,
                  });
                  setReloadCount((count) => count + 1);
                }}
              >
                Retry
              </Button>
            }
          />
        )}

        <Table
          className="invoice-items"
          rowKey={(item, index) =>
            getValue(item, "id", "Id") ?? `${orderId}-item-${index}`
          }
          columns={itemColumns}
          dataSource={orderItems}
          loading={loading}
          pagination={false}
          size="middle"
          scroll={{ x: 700 }}
          locale={{ emptyText: "No order items found" }}
        />

        <section className="invoice-summary" aria-label="Invoice summary">
          <Title level={5}>Payment summary</Title>
          <div className="invoice-summary-row">
            <Text>Sub total</Text>
            <Text>{formatAmount(subtotal)}</Text>
          </div>
          <div className="invoice-summary-row">
            <Text>Discount</Text>
            <Text>- {formatAmount(discount)}</Text>
          </div>
          <div className="invoice-summary-row invoice-summary-grand">
            <Text strong>Grand total</Text>
            <Text strong>{formatAmount(grandTotal)}</Text>
          </div>
          <div className="invoice-summary-row">
            <Text>Advance amount</Text>
            <Text>{formatAmount(advanceAmount)}</Text>
          </div>
          <div className="invoice-summary-row invoice-summary-balance">
            <Text strong>Balance</Text>
            <Text strong>{formatAmount(balance)}</Text>
          </div>
        </section>

        {getValue(order, "specialNotes", "SpecialNotes", "notes", "Notes") && (
          <div className="invoice-notes">
            <Text strong>Notes</Text>
            <Text>
              {getValue(order, "specialNotes", "SpecialNotes", "notes", "Notes")}
            </Text>
          </div>
        )}

        <footer className="invoice-footer">
          <Text strong>Thank you for choosing Class Dry Clean.</Text>
          <Text type="secondary">We appreciate your business.</Text>
        </footer>
      </Card>
    </div>
  );
};

export default PrintInvoice;
