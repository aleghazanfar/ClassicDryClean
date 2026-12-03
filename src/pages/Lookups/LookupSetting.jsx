import { Tabs } from "antd";
import ManageArticle from "../../components/Lookups/ManageArticle";
import ManagePricing from "../../components/Lookups/ManagePricing";
import ManageServices from "../../components/Lookups/ManageServices";

const LookupSetting = () => {
  const tabItems = [
    {
      key: "articles",
      label: "Articles",
      children: <ManageArticle />,
    },
    {
      key: "services",
      label: "Services",
      children: <ManageServices />,
    },
    {
      key: "pricing",
      label: "Pricing",
      children: <ManagePricing />,
    },
  ];

  return (
    <section>
      <Tabs defaultActiveKey="articles" destroyOnHidden items={tabItems} />
    </section>
  );
};

export default LookupSetting;
