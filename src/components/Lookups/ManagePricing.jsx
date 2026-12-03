import { useCallback, useEffect, useState } from "react";
import {
  Button,
  Card,
  Col,
  Empty,
  Form,
  Input,
  InputNumber,
  Row,
  Select,
  Space,
  Switch,
  Tag,
  Table,
  Typography,
  message,
} from "antd";
import {
  EditOutlined,
  PlusOutlined,
  ReloadOutlined,
  SaveOutlined,
} from "@ant-design/icons";
import axios from "axios";

const { Title, Text } = Typography;

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;
const LOOKUP_ENDPOINT = `${API_BASE_URL}/Lookup`;
const PRICE_ENDPOINT = `${API_BASE_URL}/ArticleServicePrice`;

const ManagePricing = () => {
  const [form] = Form.useForm();

  const [categories, setCategories] = useState([]);
  const [articlesByCategory, setArticlesByCategory] = useState({});
  const [services, setServices] = useState([]);
  const [prices, setPrices] = useState([]);

  const [selectedCategoryId, setSelectedCategoryId] = useState();
  const [editingId, setEditingId] = useState(null);
  const [loadingEditId, setLoadingEditId] = useState(null);

  const [loadingCategories, setLoadingCategories] = useState(false);
  const [loadingArticles, setLoadingArticles] = useState({});
  const [loadingServices, setLoadingServices] = useState(false);
  const [loadingPrices, setLoadingPrices] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [search, setSearch] = useState("");

  // Load categories.
  const loadCategories = useCallback(async () => {
    setLoadingCategories(true);

    try {
      const response = await axios.get(`${LOOKUP_ENDPOINT}/type/Category`);

      const data = Array.isArray(response.data) ? response.data : [];

      setCategories(data);

      setSelectedCategoryId((current) =>
        data.some((category) => category.id === current)
          ? current
          : data[0]?.id,
      );
    } catch (error) {
      console.error("Error loading categories:", error);
      message.error("Unable to load categories.");
    } finally {
      setLoadingCategories(false);
    }
  }, []);

  // Load articles for a category.
  const loadArticles = useCallback(async (categoryId) => {
    if (!categoryId) {
      return;
    }

    setLoadingArticles((previous) => ({ ...previous, [categoryId]: true }));

    try {
      const response = await axios.get(
        `${LOOKUP_ENDPOINT}/category/${categoryId}`,
      );

      setArticlesByCategory((previous) => ({
        ...previous,
        [categoryId]: Array.isArray(response.data) ? response.data : [],
      }));
    } catch (error) {
      console.error("Error loading articles:", error);
      setArticlesByCategory((previous) => ({ ...previous, [categoryId]: [] }));
      message.error("Unable to load articles.");
    } finally {
      setLoadingArticles((previous) => ({ ...previous, [categoryId]: false }));
    }
  }, []);

  // Load services.
  const loadServices = useCallback(async () => {
    setLoadingServices(true);

    try {
      const response = await axios.get(`${LOOKUP_ENDPOINT}/type/Service`);

      setServices(Array.isArray(response.data) ? response.data : []);
    } catch (error) {
      console.error("Error loading services:", error);
      message.error("Unable to load services.");
    } finally {
      setLoadingServices(false);
    }
  }, []);

  // Load all configured prices.
  const loadPrices = useCallback(async () => {
    setLoadingPrices(true);

    try {
      const response = await axios.get(PRICE_ENDPOINT);

      setPrices(Array.isArray(response.data) ? response.data : []);
    } catch (error) {
      console.error("Error loading configured prices:", error);
      message.error("Unable to load configured prices.");
    } finally {
      setLoadingPrices(false);
    }
  }, []);

  useEffect(() => {
    queueMicrotask(() => {
      loadCategories();
      loadServices();
      loadPrices();
    });
  }, [loadCategories, loadServices, loadPrices]);

  useEffect(() => {
    if (!selectedCategoryId) return undefined;
    const timeoutId = window.setTimeout(
      () => loadArticles(selectedCategoryId),
      0,
    );
    return () => window.clearTimeout(timeoutId);
  }, [selectedCategoryId, loadArticles]);

  // Category selection.
  const handleCategoryChange = (categoryId) => {
    setSelectedCategoryId(categoryId);
    form.setFieldsValue({ articleId: undefined });
  };

  // Reset form and editing state.
  const resetForm = () => {
    form.resetFields();
    form.setFieldsValue({
      isLocked: true,
    });
    setEditingId(null);
  };

  // Create or update a price record.
  const handleSubmit = async (values) => {
    if (!selectedCategoryId) {
      message.warning("Please select a category.");
      return;
    }

    setSubmitting(true);

    try {
      const payload = {
        articleId: values.articleId,
        serviceId: values.serviceId,
        price: values.price,
        isLocked: values.isLocked ?? true,
        isActive: true,
        ...(editingId !== null && { id: editingId }),
      };

      if (editingId !== null) {
        await axios.post(PRICE_ENDPOINT, payload);
        message.success("Price updated successfully.");
      } else {
        await axios.post(PRICE_ENDPOINT, payload);

        message.success("Price added successfully.");
      }

      resetForm();

      await loadPrices();
    } catch (error) {
      console.error("Error saving price:", error);

      message.error(
        error.response?.data?.message ||
          error.response?.data?.title ||
          "Unable to save price.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  // Populate form for editing.
  const handleEdit = async (record) => {
    try {
      setLoadingEditId(record.id);

      // 1. Retrieve the complete price record.
      const response = await axios.get(`${PRICE_ENDPOINT}/${record.id}`);

      const priceRecord = response.data;

      // 2. Set the category.
      setSelectedCategoryId(priceRecord.categoryId);

      // 3. Populate all form fields; the category effect loads its article options.
      form.setFieldsValue({
        articleId: priceRecord.articleId,
        serviceId: priceRecord.serviceId,
        price: priceRecord.price,
        isLocked: priceRecord.isLocked,
      });

      // 4. Set edit mode.
      setEditingId(priceRecord.id);

      window.scrollTo({
        top: 0,
        behavior: "smooth",
      });
    } catch (error) {
      console.error("Error loading price for editing:", error);

      message.error(
        error.response?.data?.message ||
          "Unable to load price record for editing.",
      );
    } finally {
      setLoadingEditId(null);
    }
  };

  const filteredPrices = prices.filter((record) =>
    [
      record.id,
      record.categoryName,
      record.articleName,
      record.serviceName,
    ].some((value) =>
      String(value ?? "")
        .toLowerCase()
        .includes(search.trim().toLowerCase()),
    ),
  );

  const columns = [
    {
      title: "Id",
      dataIndex: "id",
      key: "id",
      width: 75,
    },
    {
      title: "Category",
      dataIndex: "categoryName",
      key: "categoryName",
    },
    {
      title: "Article",
      dataIndex: "articleName",
      key: "articleName",
    },
    {
      title: "Service",
      dataIndex: "serviceName",
      key: "serviceName",
    },
    {
      title: "Price (PKR)",
      dataIndex: "price",
      key: "price",
      align: "right",
      render: (price) =>
        Number(price).toLocaleString("en-PK", {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        }),
    },
    {
      title: "Locked",
      dataIndex: "isLocked",
      key: "isLocked",
      render: (isLocked) => (
        <Tag color={isLocked ? "volcano" : "green"}>
          {isLocked ? "Locked" : "Unlocked"}
        </Tag>
      ),
    },
    {
      title: "Status",
      dataIndex: "isActive",
      key: "isActive",
      render: (isActive) => (
        <Tag color={isActive === false ? "default" : "blue"}>
          {isActive === false ? "Inactive" : "Active"}
        </Tag>
      ),
    },
    {
      title: "Actions",
      key: "actions",
      width: 100,
      render: (_, record) => (
        <Button
          type="link"
          icon={<EditOutlined />}
          loading={loadingEditId === record.id}
          onClick={() => handleEdit(record)}
        >
          Edit
        </Button>
      ),
    },
  ];

  return (
    <div
      style={{
        padding: 24,
        maxWidth: 1440,
        margin: "0 auto",
      }}
    >
      <Space direction="vertical" size={4} style={{ marginBottom: 24 }}>
        <Title level={3} style={{ margin: 0 }}>
          Manage Article Service Prices
        </Title>

        <Text type="secondary">
          Configure prices and price-lock rules for each article and service
          combination.
        </Text>
      </Space>

      <Card
        title={
          editingId !== null
            ? `Edit Price #${editingId}`
            : "Configure New Price"
        }
        style={{ marginBottom: 24 }}
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={handleSubmit}
          initialValues={{ isLocked: true }}
          requiredMark="optional"
        >
          <Row gutter={[16, 8]}>
            <Col xs={24} md={6}>
              <Form.Item label="Category" required>
                <Select
                  showSearch
                  optionFilterProp="label"
                  placeholder="Select category"
                  value={selectedCategoryId}
                  loading={loadingCategories}
                  onChange={handleCategoryChange}
                  options={categories.map((item) => ({
                    value: item.id,
                    label: item.name,
                  }))}
                  showSearch
                  optionFilterProp="label"
                />
              </Form.Item>
            </Col>

            <Col xs={24} md={6}>
              <Form.Item
                name="articleId"
                label="Article"
                rules={[
                  {
                    required: true,
                    message: "Please select an article.",
                  },
                ]}
              >
                <Select
                  placeholder="Select article"
                  loading={loadingArticles[selectedCategoryId] ?? false}
                  disabled={!selectedCategoryId}
                  options={(articlesByCategory[selectedCategoryId] || []).map(
                    (item) => ({
                      value: item.id,
                      label: item.name,
                    }),
                  )}
                  showSearch
                  optionFilterProp="label"
                />
              </Form.Item>
            </Col>

            <Col xs={24} md={6}>
              <Form.Item
                name="serviceId"
                label="Service"
                rules={[
                  {
                    required: true,
                    message: "Please select a service.",
                  },
                ]}
              >
                <Select
                  placeholder="Select service"
                  loading={loadingServices}
                  options={services.map((item) => ({
                    value: item.id,
                    label: item.name,
                  }))}
                  showSearch
                  optionFilterProp="label"
                />
              </Form.Item>
            </Col>

            <Col xs={24} md={6}>
              <Form.Item
                name="price"
                label="Price (PKR)"
                rules={[
                  {
                    required: true,
                    message: "Please enter a price.",
                  },
                  {
                    type: "number",
                    min: 0,
                    message: "Price cannot be negative.",
                  },
                ]}
              >
                <InputNumber
                  min={0}
                  precision={2}
                  step={50}
                  placeholder="Enter price"
                  style={{ width: "100%" }}
                />
              </Form.Item>
            </Col>

            <Col xs={24} md={8}>
              <Form.Item
                name="isLocked"
                label="Lock Price"
                valuePropName="checked"
              >
                <Switch checkedChildren="Locked" unCheckedChildren="Unlocked" />
              </Form.Item>
            </Col>

            <Col xs={24}>
              <Space>
                <Button
                  type="primary"
                  htmlType="submit"
                  icon={
                    editingId !== null ? <SaveOutlined /> : <PlusOutlined />
                  }
                  loading={submitting}
                >
                  {editingId !== null ? "Update Price" : "Add Price"}
                </Button>

                {editingId !== null && (
                  <Button onClick={resetForm}>Cancel Edit</Button>
                )}
              </Space>
            </Col>
          </Row>
        </Form>
      </Card>

      <Card
        title={
          <Space>
            <span>Configured Prices</span>
            <Tag>{prices.length} records</Tag>
          </Space>
        }
        extra={
          <Space>
            <Input.Search
              aria-label="Search configured prices"
              placeholder="Search category, article, service"
              allowClear
              onChange={(event) => setSearch(event.target.value)}
              style={{ width: "min(280px, 55vw)" }}
            />
            <Button
              icon={<ReloadOutlined />}
              onClick={loadPrices}
              loading={loadingPrices}
            >
              Refresh
            </Button>
          </Space>
        }
      >
        <Table
          rowKey="id"
          columns={columns}
          dataSource={filteredPrices}
          loading={loadingPrices}
          pagination={{
            pageSize: 10,
            showSizeChanger: true,
            showTotal: (total) => `${total} matching price records`,
          }}
          locale={{
            emptyText: <Empty description="No configured prices found." />,
          }}
          scroll={{ x: 900 }}
        />
      </Card>
    </div>
  );
};

export default ManagePricing;
