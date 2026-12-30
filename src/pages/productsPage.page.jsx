import { Routes, Route } from "react-router-dom";
import CataloguePage from "./catalogue.page";
import ProductDetailPage from "./productDetail.page";

const ProductsPage = () => {
  return (
    <Routes>
      <Route index element={<CataloguePage />} />
      <Route path="all" element={<CataloguePage />} />
      <Route path=":categorySlug/:productSlug" element={<ProductDetailPage />} />
      <Route path=":slug" element={<CataloguePage />} />
    </Routes>
  );
};

export default ProductsPage;
