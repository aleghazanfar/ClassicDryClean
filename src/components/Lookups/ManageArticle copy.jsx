import { useCallback, useEffect, useState } from "react";
import {
  Button,
  Card,
  Empty,
  Form,
  Input,
  message,
  Select,
  Table,
  Typography,
} from "antd";
import { PlusOutlined, ReloadOutlined } from "@ant-design/icons";
import axios from "axios";
import "./ManageArticle.css";

const baseUrl = import.meta.env.VITE_API_BASE_URL;

const LOOKUP_ENDPOINT = "/lookup";

// Confirm these values against your backend enum.
const LOOKUP_TYPES = {
  CATEGORY: "Category",
  ARTICLE: "Article",
  SERVICE: "Service",
};

// Normalize the response returned by the lookup API.
const getLookupRows = (response) => {
  const data = response?.data ?? response;

  if (Array.isArray(data)) {
    return data;
  }

  // Supports APIs returning { data: [...] }.
  if (Array.isArray(data?.data)) {
    return data.data;
  }

  // Supports APIs returning { items: [...] }.
  if (Array.isArray(data?.items)) {
    return data.items;
  }

  throw new Error("The lookup API returned an unexpected response format.");
};

// Normalize a lookup record.
const normalizeLookup = (item) => ({
  id: item.id ?? item.Id ?? item.lookupId ?? item.lookupID,
  name: String(item.name ?? item.Name ?? "").trim(),
  lookUpType: item.lookUpType ?? item.LookUpType,
  isActive: item.isActive ?? item.IsActive ?? true,
});

// Reusable API error handler.
const getApiErrorMessage = (error, fallbackMessage) => {
  if (axios.isAxiosError(error)) {
    if (error.response) {
      const responseData = error.response.data;

      return (
        responseData?.message ??
        responseData?.Message ??
        responseData?.title ??
        `${fallbackMessage} (HTTP ${error.response.status}).`
      );
    }

    if (error.request) {
      return "Unable to connect to the server. Please check your connection.";
    }
  }

  return error instanceof Error ? error.message : fallbackMessage;
};

const ManageArticle = () => {
  const [form] = Form.useForm();
  const [messageApi, contextHolder] = message.useMessage();

  const [rows, setRows] = useState([]);
  const [categories, setCategories] = useState([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState("");

  // Load categories and articles.
  const loadLookups = useCallback(
    async (signal) => {
      setLoading(true);
      setLoadError("");

      try {
        // Load categories.
        const categoryResponse = await axios.get(
          `${baseUrl}${LOOKUP_ENDPOINT}`,
          {
            params: {
              type: LOOKUP_TYPES.CATEGORY,
            },
            signal,
          },
        );

        const categoryData = getLookupRows(categoryResponse);

        const normalizedCategories = categoryData
          .map(normalizeLookup)
          .filter((item) => item.name && item.isActive !== false);

        setCategories(normalizedCategories);

        // Load articles.
        //
        // IMPORTANT:
        // This assumes the API supports filtering by lookUpType.
        // Confirm the parameter name and expected value in your API.
        const articleResponse = await axios.get(
          `${baseUrl}${LOOKUP_ENDPOINT}`,
          {
            params: {
              type: LOOKUP_TYPES.ARTICLE,
            },
            signal,
          },
        );

        const articleData = getLookupRows(articleResponse);

        const normalizedArticles = articleData
          .map(normalizeLookup)
          .filter((item) => item.name)
          .map((item) => ({
            key: item.id,
            id: item.id,
            Article: item.name,
          }));

        setRows(normalizedArticles);
      } catch (error) {
        if (signal?.aborted) {
          return;
        }

        const errorMessage = getApiErrorMessage(
          error,
          "Unable to load lookup data.",
        );

        setLoadError(errorMessage);
        messageApi.error(errorMessage);
      } finally {
        if (!signal?.aborted) {
          setLoading(false);
        }
      }
    },
    [messageApi],
  );

  useEffect(() => {
    const controller = new AbortController();

    loadLookups(controller.signal);

    return () => {
      controller.abort();
    };
  }, [loadLookups]);

  // Submit a new article.
  const handleSubmit = async (values) => {
    const articleName = values.article.trim();
    const categoryId = values.category;

    // Prevent duplicate article names.
    const duplicateExists = rows.some(
      (row) =>
        row.Article.toLocaleLowerCase() === articleName.toLocaleLowerCase(),
    );

    if (duplicateExists) {
      messageApi.warning("An article with this name already exists.");
      return;
    }

    setSaving(true);

    try {
      const payload = {
        name: articleName,
        lookUpType: LOOKUP_TYPES.ARTICLE,
        isLocked: true,
        isActive: true,
        sortOrder: rows.length + 1,

        // IMPORTANT:
        // Add categoryId only after confirming the DTO supports it.
        //
        // For example:
        // categoryId: categoryId,
      };

      const response = await axios.post(
        `${baseUrl}${LOOKUP_ENDPOINT}`,
        payload,
      );

      // Handle APIs that return the created record.
      const responseData = response.data;

      const createdRecord =
        responseData?.data ?? responseData?.Data ?? responseData;

      const createdId =
        createdRecord?.id ??
        createdRecord?.Id ??
        createdRecord?.lookupId ??
        createdRecord?.lookupID;

      if (createdId == null) {
        // The server may have saved the record successfully
        // without returning its ID.
        //
        // Reload authoritative data rather than inventing an ID.
        await loadLookups();

        form.resetFields(["article"]);

        messageApi.success("Article added successfully.");

        return;
      }

      const newRow = {
        key: createdId,
        id: createdId,
        Article: createdRecord?.name ?? createdRecord?.Name ?? articleName,
      };

      setRows((currentRows) => [...currentRows, newRow]);

      form.resetFields(["article"]);

      messageApi.success("Article added successfully.");
    } catch (error) {
      messageApi.error(
        getApiErrorMessage(error, "Unable to save the article."),
      );
    } finally {
      setSaving(false);
    }
  };

  // Table columns.
  const columns = [
    {
      title: "Article ID",
      dataIndex: "id",
      key: "id",
      width: 120,
    },
    {
      title: "Article",
      dataIndex: "Article",
      key: "article",
    },
  ];

  return (
    <section className="manage-article">
      {contextHolder}

      <div className="manage-article-heading">
        <Typography.Title level={4}>Manage Articles</Typography.Title>

        <Typography.Text type="secondary">
          Add and view articles.
        </Typography.Text>
      </div>

      {/* Create Article Form */}
      <Card className="manage-article-card" title="Add Article">
        <Form
          form={form}
          layout="vertical"
          onFinish={handleSubmit}
          className="manage-article-form"
          disabled={saving}
        >
          <Form.Item
            label="Category"
            name="category"
            rules={[
              {
                required: true,
                message: "Please select a category.",
              },
            ]}
          >
            <Select
              placeholder="Select a category"
              loading={loading}
              disabled={
                loading || Boolean(loadError) || categories.length === 0
              }
              options={categories.map((category) => ({
                value: category.id ?? category.name,
                label: category.name,
              }))}
              showSearch
              optionFilterProp="label"
              notFoundContent={loading ? "Loading..." : "No categories found"}
            />
          </Form.Item>

          <Form.Item
            label="Article"
            name="article"
            rules={[
              {
                required: true,
                whitespace: true,
                message: "Please enter an article name.",
              },
              {
                max: 100,
                message: "Article must be 100 characters or fewer.",
              },
            ]}
          >
            <Input placeholder="Enter article name" maxLength={100} showCount />
          </Form.Item>

          <Form.Item className="manage-article-submit">
            <Button
              type="primary"
              htmlType="submit"
              icon={<PlusOutlined />}
              loading={saving}
              disabled={
                loading || Boolean(loadError) || categories.length === 0
              }
            >
              Add Article
            </Button>
          </Form.Item>
        </Form>
      </Card>

      {/* Article List */}
      <Card
        className="manage-article-card"
        title="Articles"
        extra={
          <Button
            icon={<ReloadOutlined />}
            onClick={() => loadLookups()}
            loading={loading}
          >
            Refresh
          </Button>
        }
      >
        {loadError ? (
          <div>
            <Typography.Text type="danger" role="alert">
              {loadError}
            </Typography.Text>

            <br />

            <Button
              type="link"
              onClick={() => loadLookups()}
              disabled={loading}
            >
              Try again
            </Button>
          </div>
        ) : (
          <Table
            rowKey="key"
            columns={columns}
            dataSource={rows}
            loading={loading}
            pagination={{
              pageSize: 8,
              showSizeChanger: false,
              showTotal: (total) => `Total ${total} articles`,
            }}
            locale={{
              emptyText: <Empty description="No articles found" />,
            }}
            scroll={{ x: 360 }}
          />
        )}
      </Card>
    </section>
  );
};

export default ManageArticle;
