import { getOptimizedImageUrl } from "./image.utils";

export const getLabelTextureUrl = (product) => getOptimizedImageUrl(product?.image, "card");
