import { useEffect, useState } from "react";
import axios from "axios";
import { Link, useParams } from "react-router-dom";
import AddButton from "../components/add-button/add-button.component";
import GiftHint from "../components/card/gift-hint.component";
import GameInvite from "../components/game/game-invite.component";
import { ProductCombos } from "../components/offers/combo-list.component";
import LoadingSpinner from "../components/loading-spinner/loading-spinner.component";
import ProductCard from "../components/productCard/productCard.component";
import ProductPhoto from "../components/product-photo/product-photo.component";
import ProductReviews, { ProductRating } from "../components/reviews/product-reviews.component";
import QuantityStepper from "../components/quantity-stepper/quantity-stepper.component";
import ScheduleNotice from "../components/schedule/schedule-notice.component";
import ShareButton from "../components/share-button/share-button.component";
import { useLocale } from "../context/locale.context";
import { rememberForHead } from "../hooks/usePageHead.hook";
import { apiUrl } from "../utils/api.utils";
import { categoryTitle } from "../utils/category.utils";
import { fill, tierFor, tiersOf } from "../utils/offers/offers";
import { clampQuantityToStock, formatPrice, getProductCategorySlug, getProductDetailPath, getProductStock, productFlavour, productTitle, shopText } from "../utils/product.utils";

const ProductDetailPage = () => {
  const { productSlug } = useParams();
  const { localize, t } = useLocale();
  const [product, setProduct] = useState(null);
  const [relatedProducts, setRelatedProducts] = useState([]);
  const [quantity, setQuantity] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    const fetchProduct = async () => {
      setIsLoading(true);
      setErrorMessage("");
      setRelatedProducts([]);
      try {
        const response = await axios.get(apiUrl(`/api/products/getProductBySlug/${productSlug}`));
        setProduct(response.data);
        rememberForHead({ product: response.data });
        setQuantity(clampQuantityToStock(1, response.data.stock));
        if (response.data.category?._id) {
          const relatedResponse = await axios.get(apiUrl(`/api/products/getProductByCategoryId/${response.data.category._id}`));
          setRelatedProducts(relatedResponse.data.filter((item) => item._id !== response.data._id).slice(0, 4));
        }
      } catch (_error) {
        setErrorMessage(t("productDetailLoadFailed"));
      } finally {
        setIsLoading(false);
      }
    };
    fetchProduct();
  }, [productSlug, t]);

  if (isLoading) return <LoadingSpinner />;
  if (errorMessage || !product) {
    return (
      <section className="wrap py-16">
        <div className="brand-panel max-w-3xl p-7">
          <p role="alert" className="mb-5">{errorMessage || t("productDetailLoadFailed")}</p>
          <Link className="brand-button" to={localize("/products/all")}>{t("viewProducts")}</Link>
        </div>
      </section>
    );
  }

  const stock = getProductStock(product);
  const isSoldOut = stock <= 0;
  const detail = product.description || {};
  const tiers = tiersOf(product);
  const tier = tierFor(product, quantity);

  return (
    <section className="wrap pb-20 pt-6 md:pt-8">
      <Link
        className="inline-flex min-h-11 items-center gap-2 font-medium text-soft hover:text-cream"
        to={localize(`/products/${getProductCategorySlug(product)}`)}
      >
        <ion-icon name="arrow-back-outline"></ion-icon>
        {product.category ? categoryTitle(product.category) : t("products")}
      </Link>
      <div className="mt-4 grid items-center gap-7 md:grid-cols-2 lg:gap-14">
        <div className="aspect-[4/5] max-h-[680px] w-full overflow-hidden rounded-[20px] bg-raise">
          <ProductPhoto image={product.image} alt={productTitle(product)} variant="large" fallback={<span className="no-photo">{productFlavour(product)}<small>{t("imagePending")}</small></span>} />
        </div>
        <div>
          <h1 className="section-title">{productTitle(product)}</h1>
          {product.vol && <p className="mt-3 text-lg text-soft">{product.vol}</p>}
          <ProductRating rating={product.rating} />
          {tier ? (
            <p className="mt-6 font-heading text-4xl font-bold">{formatPrice(tier.price)} <s className="text-xl font-normal text-soft">{product.price}</s></p>
          ) : (
            <p className="mt-6 font-heading text-4xl font-bold">{product.price}</p>
          )}
          <p className="mt-2 text-soft">{isSoldOut ? t("soldOut") : `${t("stock")}: ${stock}`}</p>
          <div className="mt-7 flex flex-wrap items-center gap-3">
            {!isSoldOut && (
              <QuantityStepper
                quantity={quantity}
                max={stock}
                onStep={(step) => setQuantity(clampQuantityToStock(quantity + step, stock))}
              />
            )}
            <AddButton product={product} quantity={quantity} text />
            <ShareButton title={`${productTitle(product)} ${product.vol || ""}`.trim()} path={getProductDetailPath(product)} />
          </div>
          {tiers.length > 0 && (
            <dl className="tier-list" aria-label={t("tierTitle")}>
              {tiers.map(({ from, price }) => (
                <div key={from} data-on={tier?.from === from || undefined}><dt>{fill(t("tierRow"), { from })}</dt><dd>{fill(t("tierEach"), { price: formatPrice(price) })}</dd></div>
              ))}
            </dl>
          )}
          <p className="mt-5 text-sm text-soft">{t("bulkAsk")} <Link className="inline-block py-2 font-semibold text-cream underline underline-offset-4" to={localize("/so-luong-lon")}>{t("bulkLink")}</Link></p>
          <ScheduleNotice className="mt-6 max-w-[65ch]" />
          <GiftHint className="mt-4 max-w-[65ch]" />
          <GameInvite />
          {(detail.descriptionTitle || detail.description) && (
            <div className="mt-9 max-w-[65ch] border-t border-edge pt-7">
              {detail.descriptionTitle && <h2 className="font-heading text-xl font-bold">{shopText(detail.descriptionTitle)}</h2>}
              {detail.description && <p className="mt-3 whitespace-pre-line leading-7 text-soft">{shopText(detail.description)}</p>}
            </div>
          )}
        </div>
      </div>
      <ProductCombos productId={product._id} />
      {product.rating && <ProductReviews key={product._id} product={product} />}
      {relatedProducts.length > 0 && (
        <div className="mt-20">
          <h2 className="mb-6 font-heading text-3xl font-bold">{t("relatedProducts")}</h2>
          <div className="product-grid">
            {relatedProducts.map((relatedProduct) => <ProductCard key={relatedProduct._id} product={relatedProduct} />)}
          </div>
        </div>
      )}
    </section>
  );
};

export default ProductDetailPage;
