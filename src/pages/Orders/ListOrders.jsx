import { useEffect, useMemo, useState } from "react";
import {
  PlusOutlined,
  PrinterOutlined,
  SearchOutlined,
} from "@ant-design/icons";
import {
  Button,
  Card,
  Input,
  message,
  Space,
  Table,
  Tag,
  Typography,
} from "antd";
import axios from "axios";
import dayjs from "dayjs";
import { useNavigate } from "react-router-dom";
import "./Orders.css";

const { Text, Title } = Typography;
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;
const ORDER_ENDPOINT = new URL("Order/listOrders", API_BASE_URL).toString();

const getOrderValue = (order, camelCaseKey, pascalCaseKey = camelCaseKey) =>
  order[camelCaseKey] ?? order[pascalCaseKey];

const displayValue = (value) => value ?? "-";

const formatDate = (value) => {
  if (!value) return "-";
  const date = dayjs(value);
  return date.isValid() ? date.format("DD MMM YYYY") : value;
};

const formatAmount = (value) => {
  if (value === null || value === undefined || value === "") return "-";
  const amount = Number(value);
  return Number.isFinite(amount)
    ? amount.toLocaleString("en-PK", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })
    : value;
};

const getStatusColor = (status) => {
  const normalizedStatus = String(status ?? "").toLowerCase();
  if (normalizedStatus.includes("partial")) return "warning";
  if (normalizedStatus.includes("unpaid")) return "error";
  if (normalizedStatus.includes("paid")) return "success";
  return "default";
};

const ListOrders = () => {
  const navigate = useNavigate();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchText, setSearchText] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    const loadOrders = async () => {
      try {
        const response = await axios.get(ORDER_ENDPOINT, {
          signal: controller.signal,
        });
        const data = Array.isArray(response.data)
          ? response.data
          : response.data?.data;

        if (!Array.isArray(data)) {
          throw new Error("The orders API returned an invalid response.");
        }

        setOrders(data);
      } catch (error) {
        if (controller.signal.aborted) return;
        console.error("Error loading orders:", error);
        message.error("Unable to load orders.");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };

    loadOrders();
    return () => controller.abort();
  }, []);

  const filteredOrders = useMemo(() => {
    const query = searchText.trim().toLowerCase();
    if (!query) return orders;

    return orders.filter((order) =>
      [
        getOrderValue(order, "id", "Id"),
        getOrderValue(order, "invoiceNo", "InvoiceNo"),
        getOrderValue(order, "customerName", "CustomerName"),
        getOrderValue(order, "whatsAppNumber", "WhatsAppNumber"),
      ].some((value) => String(value ?? "").toLowerCase().includes(query)),
    );
  }, [orders, searchText]);

  const columns = [
    {
      title: "Invoice",
      dataIndex: "invoiceNo",
      key: "invoiceNo",
      width: 130,
      render: (_, order) => (
        <Text strong>
          {displayValue(getOrderValue(order, "invoiceNo", "InvoiceNo"))}
        </Text>
      ),
    },
    {
      title: "Customer",
      dataIndex: "customerName",
      key: "customerName",
      render: (_, order) => (
        <Space direction="vertical" size={0}>
          <Text strong>
            {displayValue(getOrderValue(order, "customerName", "CustomerName"))}
          </Text>
          <Text type="secondary">
            {displayValue(
              getOrderValue(order, "whatsAppNumber", "WhatsAppNumber"),
            )}
          </Text>
        </Space>
      ),
      sorter: (first, second) =>
        String(getOrderValue(first, "customerName", "CustomerName") ?? "")
          .toLowerCase()
          .localeCompare(
            String(
              getOrderValue(second, "customerName", "CustomerName") ?? "",
            ).toLowerCase(),
          ),
    },
    {
      title: "Order date",
      dataIndex: "receiveDate",
      key: "receiveDate",
      width: 140,
      render: (_, order) =>
        formatDate(
          getOrderValue(order, "receiveDate", "ReceiveDate") ??
            getOrderValue(order, "orderDate", "OrderDate"),
        ),
    },
    {
      title: "Delivery date",
      dataIndex: "deliveryDate",
      key: "deliveryDate",
      width: 140,
      render: (_, order) =>
        formatDate(getOrderValue(order, "deliveryDate", "DeliveryDate")),
    },
    {
      title: "Total",
      dataIndex: "totalAmount",
      key: "totalAmount",
      align: "right",
      width: 130,
      render: (_, order) =>
        formatAmount(
          getOrderValue(order, "totalAmount", "TotalAmount") ??
            getOrderValue(order, "grandTotal", "GrandTotal"),
        ),
    },
    {
      title: "Balance",
      dataIndex: "balanceAmount",
      key: "balanceAmount",
      align: "right",
      width: 130,
      render: (_, order) =>
        formatAmount(
          getOrderValue(order, "balanceAmount", "BalanceAmount") ??
            getOrderValue(order, "balanceDue", "BalanceDue"),
        ),
    },
    {
      title: "Status",
      dataIndex: "status",
      key: "status",
      width: 140,
      render: (_, order) => {
        const status =
          getOrderValue(order, "status", "Status") ??
          getOrderValue(order, "paymentStatus", "PaymentStatus");
        return status ? (
          <Tag color={getStatusColor(status)}>{status}</Tag>
        ) : (
          "-"
        );
      },
    },
    {
      title: "Print",
      key: "print",
      align: "center",
      width: 110,
      render: (_, order) => (
        <Button
          type="text"
          icon={<PrinterOutlined />}
          aria-label={`Print invoice ${getOrderValue(order, "invoiceNo", "InvoiceNo") ?? ""}`}
          onClick={() =>
            navigate("/printInvoice", {
              state: { order },
            })
          }
        >
          Print
        </Button>
      ),
    },
  ];

  return (
    <div className="orders-page">
      <Card className="orders-card">
        <div className="orders-toolbar">
          <div>
            <Title level={3} style={{ margin: 0 }}>
              Orders
            </Title>
            <Text type="secondary">
              View and manage customer orders and invoices.
            </Text>
          </div>
          <Space wrap>
            <Input
              allowClear
              aria-label="Search orders"
              placeholder="Search invoice, customer, or contact"
              prefix={<SearchOutlined />}
              value={searchText}
              onChange={(event) => setSearchText(event.target.value)}
              className="orders-search"
            />
            <Button
              type="primary"
              icon={<PlusOutlined />}
              onClick={() => navigate("/createOrder")}
            >
              Create order
            </Button>
          </Space>
        </div>

        <Table
          rowKey={(order) =>
            getOrderValue(order, "id", "Id") ??
            getOrderValue(order, "invoiceNo", "InvoiceNo")
          }
          columns={columns}
          dataSource={filteredOrders}
          loading={loading}
          size="middle"
          pagination={{
            showSizeChanger: true,
            showTotal: (total, range) =>
              `${range[0]}-${range[1]} of ${total} orders`,
          }}
          scroll={{ x: 1000 }}
          locale={{ emptyText: searchText ? "No matching orders" : "No orders yet" }}
        />
      </Card>
    </div>
  );
};

export default ListOrders;
