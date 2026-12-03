import { useCallback, useEffect, useState } from "react";
import {
  Button,
  Card,
  Col,
  Empty,
  Form,
  Input,
  Row,
  Space,
  Table,
  Typography,
  message,
} from "antd";
import { PlusOutlined, ReloadOutlined } from "@ant-design/icons";
import axios from "axios";

const { Title, Text } = Typography;

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;
const LOOKUP_ENDPOINT = `${API_BASE_URL}/lookup`;

const ManageServices = () => {
  const [form] = Form.useForm();

  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Load services from the API.
  const loadServices = useCallback(async () => {
    setLoading(true);

    try {
      const response = await axios.get(`${LOOKUP_ENDPOINT}/type/Service`);

      const data = Array.isArray(response.data) ? response.data : [];

      setServices(data);
    } catch (error) {
      console.error("Error loading services:", error);

      message.error(
        error.response?.data?.message || "Unable to load services.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  // Load services when the component mounts.
  useEffect(() => {
    loadServices();
  }, [loadServices]);
  //------------------------------------------------------------------Add New Service--------------------------------------------
  // Add a new service.
  const handleSubmit = async (values) => {
    const serviceName = values.serviceName.trim();

    if (!serviceName) {
      message.warning("Please enter a service name.");
      return;
    }

    // Prevent duplicate service names in the UI.
    const alreadyExists = services.some(
      (service) =>
        service.name?.trim().toLowerCase() === serviceName.toLowerCase(),
    );

    if (alreadyExists) {
      message.warning("This service already exists.");
      return;
    }

    setSubmitting(true);

    try {
      const payload = {
        parentId: null,
        name: serviceName,
        lookUpType: 3,
        isLocked: true,
        sortOrder: services.length + 1,
      };

      await axios.post(LOOKUP_ENDPOINT, payload);

      message.success("Service added successfully.");

      form.resetFields();

      // Refresh the table after insertion.
      await loadServices();
    } catch (error) {
      console.error("Error adding service:", error);

      message.error(
        error.response?.data?.message ||
          error.response?.data?.title ||
          "Unable to add service.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const columns = [
    {
      title: "Id",
      dataIndex: "id",
      key: "id",
      width: 120,
    },
    {
      title: "Service Name",
      dataIndex: "name",
      key: "name",
    },
  ];

  return (
    <div
      style={{
        padding: 24,
        maxWidth: 1200,
        margin: "0 auto",
      }}
    >
      <Space direction="vertical" size={4} style={{ marginBottom: 24 }}>
        <Title level={3} style={{ margin: 0 }}>
          Manage Services
        </Title>

        <Text type="secondary">
          Create and manage services offered by your dry-cleaning shop.
        </Text>
      </Space>

      {/* Add Service Form */}
      <Card title="Add New Service" style={{ marginBottom: 24 }}>
        <Form
          form={form}
          layout="vertical"
          onFinish={handleSubmit}
          requiredMark="optional"
        >
          <Row gutter={[16, 8]} align="bottom">
            <Col xs={24} md={18}>
              <Form.Item
                name="serviceName"
                label="Service Name"
                rules={[
                  {
                    required: true,
                    whitespace: true,
                    message: "Please enter a service name.",
                  },
                  {
                    max: 100,
                    message: "Service name cannot exceed 100 characters.",
                  },
                ]}
              >
                <Input
                  placeholder="e.g. Dry Clean, Washing, Press"
                  maxLength={100}
                  allowClear
                />
              </Form.Item>
            </Col>

            <Col xs={24} md={6}>
              <Form.Item>
                <Button
                  type="primary"
                  htmlType="submit"
                  icon={<PlusOutlined />}
                  loading={submitting}
                  block
                >
                  Add Service
                </Button>
              </Form.Item>
            </Col>
          </Row>
        </Form>
      </Card>

      {/* Services Table */}
      <Card
        title="Services"
        extra={
          <Button
            icon={<ReloadOutlined />}
            onClick={loadServices}
            loading={loading}
          >
            Refresh
          </Button>
        }
      >
        <Table
          rowKey="id"
          columns={columns}
          dataSource={services}
          loading={loading}
          pagination={{
            pageSize: 10,
            showSizeChanger: true,
            showTotal: (total) => `Total ${total} services`,
          }}
          locale={{
            emptyText: <Empty description="No services found." />,
          }}
          scroll={{ x: 400 }}
        />
      </Card>
    </div>
  );
};

export default ManageServices;
