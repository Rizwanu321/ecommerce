export function transformProductData(product: any) {
  if (!product || !product.customFields) return null;

  const fieldMap = product.customFields.reduce((acc: any, field: any) => {
    acc[field.fieldKey] = field;
    return acc;
  }, {});

  // For variant products, get price from the first active variant or the cheapest
  let defaultPrice = fieldMap.price?.value || 0;
  let defaultComparePrice = fieldMap.compareprice?.value || null;

  if (product.hasVariants && product.variants?.length > 0) {
    const activeVariants = product.variants.filter((v: any) => v.isActive);
    if (activeVariants.length > 0) {
      // Get the minimum price from active variants
      defaultPrice = Math.min(
        ...activeVariants.map((v: any) => v.price || Infinity)
      );
      // Get compare price from the variant with the lowest price
      const lowestPriceVariant = activeVariants.find(
        (v: any) => v.price === defaultPrice
      );
      defaultComparePrice = lowestPriceVariant?.comparePrice || null;
    }
  }

  return {
    _id: product._id,
    name: fieldMap.name?.value || "",
    price: defaultPrice,
    comparePrice: defaultComparePrice,
    images: fieldMap.images?.value || [],
    stock: product?.stockInfo?.totalStock || fieldMap.stock?.value || 0,
    shortDescription: fieldMap.shortdescription?.value || "",
    description:
      fieldMap.fulldescription?.value || fieldMap.shortdescription?.value || "",
    brand: fieldMap.brand?.value || "",
    features: Array.isArray(fieldMap.features?.value)
      ? fieldMap.features.value
      : [],
    category: product.category,
    categoryInfo: product.categoryInfo,
    ratings: product.ratings || 0,
    numOfReviews: product.numOfReviews || 0,
    customFields: product.customFields,
    stockInfo: product.stockInfo,
    // Variant-specific fields
    hasVariants: product.hasVariants || false,
    variantAttributes: product.variantAttributes || [],
    variants: product.variants || [],
    sizeOptions: fieldMap.size?.options || [],
    colorOptions: fieldMap.color?.options || [],
    variantOptions: fieldMap.varient?.options || [],
  };
}
