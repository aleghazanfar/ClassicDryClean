import { useCallback, useEffect, useState } from "react";
import {
  Button,
  Card,
  Col,
  Empty,
  Form,
  Input,
  Row,
  Select,
  Space,
  Table,
  Typography,
  message,
} from "antd";
import { PlusOutlined, ReloadOutlined } from "@ant-design/icons";
import axios from "axios";

const { Title, Text } = Typography;

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;

const LOOKUP_ENDPOINT = `${API_BASE_URL}/Lookup`;

const ManageArticle = () => {
  const [form] = Form.useForm();

  const [categories, setCategories] = useState([]);
  const [articles, setArticles] = useState([]);

  const [selectedCategoryId, setSelectedCategoryId] = useState(1);

  const [loadingCategories, setLoadingCategories] = useState(false);
  const [loadingArticles, setLoadingArticles] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Load categories
  const loadCategories = useCallback(async () => {
    setLoadingCategories(true);

    try {
      const response = await axios.get(`${LOOKUP_ENDPOINT}/type/Category`);

      const data = Array.isArray(response.data) ? response.data : [];
      console.log("all categories: ", data);
      setCategories(data);

      // Select category ID 1 by default, if available.
      const defaultCategory = data.find((category) => category.id === 1);

      if (defaultCategory) {
        setSelectedCategoryId(1);
      } else if (data.length > 0) {
        setSelectedCategoryId(data[0].id);
      } else {
        setSelectedCategoryId(undefined);
      }
    } catch (error) {
      console.error("Error loading categories:", error);

      message.error(
        error.response?.data?.message || "Unable to load categories.",
      );
    } finally {
      setLoadingCategories(false);
    }
  }, []);

  // Load articles for the selected category
  const loadArticles = useCallback(async (categoryId) => {
    if (!categoryId) {
      setArticles([]);
      return;
    }

    setLoadingArticles(true);

    try {
      const response = await axios.get(
        `${LOOKUP_ENDPOINT}/category/${categoryId}`,
      );

      const data = Array.isArray(response.data) ? response.data : [];

      setArticles(data);
    } catch (error) {
      console.error("Error loading articles:", error);

      setArticles([]);

      message.error(
        error.response?.data?.message || "Unable to load articles.",
      );
    } finally {
      setLoadingArticles(false);
    }
  }, []);

  // Load categories on page initialization.
  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  // Load articles whenever the selected category changes.
  useEffect(() => {
    if (selectedCategoryId) {
      loadArticles(selectedCategoryId);
    } else {
      setArticles([]);
    }
  }, [selectedCategoryId, loadArticles]);

  // Handle category selection.
  const handleCategoryChange = (categoryId) => {
    setSelectedCategoryId(categoryId);
    form.resetFields(["articleName"]);
  };

  // Insert article into the database.
  const handleSubmit = async (values) => {
    if (!selectedCategoryId) {
      message.warning("Please select a category.");
      return;
    }

    const articleName = values.articleName.trim();

    if (!articleName) {
      message.warning("Please enter an article name.");
      return;
    }

    // Prevent duplicate article names in the current category.
    const alreadyExists = articles.some(
      (article) =>
        article.name?.trim().toLowerCase() === articleName.toLowerCase(),
    );

    if (alreadyExists) {
      message.warning("This article already exists in the selected category.");
      return;
    }

    setSubmitting(true);

    try {
      const payload = {
        parentId: selectedCategoryId,
        name: articleName,
        lookUpType: 2,
        price: 0,
        isLocked: false,
        isActive: true,
        sortOrder: 0,
      };

      await axios.post(LOOKUP_ENDPOINT, payload);

      message.success("Article added successfully.");

      // Clear the input after successful insertion.
      form.resetFields(["articleName"]);

      // Refresh the table after insertion.
      await loadArticles(selectedCategoryId);
    } catch (error) {
      console.error("Error adding article:", error);

      const errorMessage =
        error.response?.data?.message ||
        error.response?.data?.title ||
        "Unable to add article. Please try again.";

      message.error(errorMessage);
    } finally {
      setSubmitting(false);
    }
  };

  // Manually refresh the article table.
  const handleRefresh = () => {
    loadArticles(selectedCategoryId);
  };

  const columns = [
    {
      title: "Id",
      dataIndex: "id",
      key: "id",
      width: 100,
    },
    {
      title: "Category",
      key: "category",
      render: () => {
        const category = categories.find(
          (item) => item.id === selectedCategoryId,
        );

        return category?.name || "-";
      },
    },
    {
      title: "Article",
      dataIndex: "name",
      key: "name",
    },
  ];

  return (
    <div style={{ padding: 24, maxWidth: 1200, margin: "0 auto" }}>
      <Space direction="vertical" size={4} style={{ marginBottom: 24 }}>
        <Title level={3} style={{ margin: 0 }}>
          Manage Articles
        </Title>

        <Text type="secondary">
          Create and manage articles for each garment category.
        </Text>
      </Space>

      <Card title="Add New Article" style={{ marginBottom: 24 }}>
        <Form
          form={form}
          layout="vertical"
          onFinish={handleSubmit}
          requiredMark="optional"
        >
          <Row gutter={[16, 8]} align="bottom">
            <Col xs={24} md={8}>
              <Form.Item label="Category" required>
                <Select
                  placeholder="Select category"
                  value={selectedCategoryId}
                  loading={loadingCategories}
                  onChange={handleCategoryChange}
                  options={categories.map((category) => ({
                    value: category.id,
                    label: category.name,
                  }))}
                  showSearch
                  optionFilterProp="label"
                  notFoundContent="No categories found"
                />
              </Form.Item>
            </Col>

            <Col xs={24} md={11}>
              <Form.Item
                name="articleName"
                label="Article Name"
                rules={[
                  {
                    required: true,
                    whitespace: true,
                    message: "Please enter an article name.",
                  },
                  {
                    max: 100,
                    message: "Article name cannot exceed 100 characters.",
                  },
                ]}
              >
                <Input
                  placeholder="e.g. Shirt, Trouser, Suit"
                  maxLength={100}
                  allowClear
                />
              </Form.Item>
            </Col>

            <Col xs={24} md={5}>
              <Form.Item>
                <Button
                  type="primary"
                  htmlType="submit"
                  icon={<PlusOutlined />}
                  loading={submitting}
                  disabled={!selectedCategoryId}
                  block
                >
                  Add Article
                </Button>
              </Form.Item>
            </Col>
          </Row>
        </Form>
      </Card>

      <Card
        title={`Articles ${
          categories.find((item) => item.id === selectedCategoryId)?.name
            ? `— ${
                categories.find((item) => item.id === selectedCategoryId).name
              }`
            : ""
        }`}
        extra={
          <Button
            icon={<ReloadOutlined />}
            onClick={handleRefresh}
            loading={loadingArticles}
            disabled={!selectedCategoryId}
          >
            Refresh
          </Button>
        }
      >
        <Table
          rowKey="id"
          columns={columns}
          dataSource={articles}
          loading={loadingArticles}
          pagination={{
            pageSize: 10,
            showSizeChanger: true,
            showTotal: (total) => `Total ${total} articles`,
          }}
          locale={{
            emptyText: (
              <Empty
                description={
                  selectedCategoryId
                    ? "No articles found for this category."
                    : "Please select a category."
                }
              />
            ),
          }}
          scroll={{ x: 500 }}
        />
      </Card>
    </div>
  );
};

export default ManageArticle;
