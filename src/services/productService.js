import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  query,
  where,
  orderBy,
  serverTimestamp,
} from 'firebase/firestore'

import { db } from '../firebaseConfigFolder/firestore.js'


const PRODUCTS_COLLECTION = 'products'


/*
 * GET ALL ACTIVE PRODUCTS
 *
 * This is what the public website uses.
 *
 * Customers will only receive products where:
 *
 * active === true
 */
export async function getActiveProducts() {
  const productsRef = collection(db, PRODUCTS_COLLECTION)

  const productsQuery = query(
    productsRef,
    where('active', '==', true),
    orderBy('createdAt', 'desc')
  )

  const snapshot = await getDocs(productsQuery)

  return snapshot.docs.map((productDoc) => ({
    id: productDoc.id,
    ...productDoc.data(),
  }))
}


/*
 * GET ONE PRODUCT
 */
export async function getProductById(productId) {
  const productRef = doc(
    db,
    PRODUCTS_COLLECTION,
    productId
  )

  const snapshot = await getDoc(productRef)

  if (!snapshot.exists()) {
    return null
  }

  return {
    id: snapshot.id,
    ...snapshot.data(),
  }
}


/*
 * GET ALL PRODUCTS
 *
 * Admin dashboard uses this.
 *
 * This includes inactive products because the administrator
 * needs to be able to see products that have been disabled.
 */
export async function getAllProducts() {
  const productsRef = collection(db, PRODUCTS_COLLECTION)

  const productsQuery = query(
    productsRef,
    orderBy('createdAt', 'desc')
  )

  const snapshot = await getDocs(productsQuery)

  return snapshot.docs.map((productDoc) => ({
    id: productDoc.id,
    ...productDoc.data(),
  }))
}


/*
 * CREATE PRODUCT
 *
 * We use the supplied product ID rather than letting Firestore
 * generate a random ID.
 *
 * Example:
 *
 * 2D-001
 * 3D-001
 */
export async function createProduct(product) {
  const productRef = doc(
    db,
    PRODUCTS_COLLECTION,
    product.id
  )

  await setDoc(productRef, {
    title: product.title,
    type: product.type,
    category: product.category,

    price: Number(product.price),

    thumbnailUrl: product.thumbnailUrl || '',
    imageUrl: product.imageUrl || '',

   active: product.active !== false,
   archived: false,

  createdAt: serverTimestamp(),
  updatedAt: serverTimestamp(),
  })
}


/*
 * UPDATE PRODUCT
 */
export async function updateProduct(productId, updates) {
  const productRef = doc(
    db,
    PRODUCTS_COLLECTION,
    productId
  )

  await updateDoc(productRef, {
    ...updates,
    price: Number(updates.price),
    updatedAt: serverTimestamp(),
  })
}


/*
 * CHANGE ACTIVE STATUS
 *
 * We don't delete a product just because it should temporarily
 * disappear from the store.
 *
 * Instead:
 *
 * active: false
 *
 * This is safer and preserves the product record.
 */
export async function setProductActive(productId, active) {
  const productRef = doc(
    db,
    PRODUCTS_COLLECTION,
    productId
  )

  await updateDoc(productRef, {
    active,
    updatedAt: serverTimestamp(),
  })
}


/*
 * DELETE PRODUCT
 *
 * We are including this for the administrator.
 *
 * Later, once products have purchases attached to them,
 * we may choose to remove this option entirely and rely
 * only on active/inactive status.
 */
/*
 * ARCHIVE PRODUCT
 *
 * We do NOT permanently delete products from the
 * admin dashboard.
 *
 * Instead, we mark the product as inactive.
 *
 * Why?
 *
 * A product may eventually be connected to:
 *
 * - orders
 * - purchases
 * - downloads
 *
 * Permanently deleting the product could leave those
 * records pointing to something that no longer exists.
 *
 * So "Archive" simply makes the product inactive.
 */
export async function archiveProduct(productId) {
  const productRef = doc(
    db,
    PRODUCTS_COLLECTION,
    productId
  )

  await updateDoc(productRef, {
    active: false,
    archived: true,
    archivedAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  })
}

/*
 * ==========================================
 * VALIDATE CART FOR CHECKOUT
 * ==========================================
 *
 * The cart is stored in the customer's browser.
 *
 * Therefore we MUST NOT trust:
 *
 * - the cart price
 * - the product title
 * - whether the product is still active
 *
 * Before checkout, we retrieve the current
 * active products from Firestore.
 *
 * This gives us the current product information.
 *
 * IMPORTANT:
 * This is still client-side validation.
 * The eventual payment/order backend must
 * perform its own validation as well.
 */

export async function validateCartForCheckout(cart) {

  // If there is nothing in the cart,
  // there is nothing to validate.
  if (!Array.isArray(cart) || cart.length === 0) {
    return {
      valid: false,
      items: [],
      unavailable: [],
      total: 0,
    }
  }


  /*
   * Get the CURRENT active products from Firestore.
   *
   * We deliberately do not use the prices stored
   * inside localStorage.
   */
  const activeProducts = await getActiveProducts()


  /*
   * Create a quick lookup table:
   *
   * product ID → current Firestore product
   *
   * Example:
   *
   * {
   *   "3D-001": { ... },
   *   "2D-001": { ... }
   * }
   */
  const productMap = new Map(
    activeProducts.map((product) => [
      product.id,
      product,
    ])
  )


  const unavailable = []
  const items = []


  /*
   * Check every item currently in the cart.
   */
  for (const cartItem of cart) {

    /*
     * Find the current Firestore version
     * of this product.
     */
    const currentProduct =
      productMap.get(cartItem.productId)


    /*
     * If it isn't in the active-product list,
     * then it is no longer available for checkout.
     *
     * This catches:
     *
     * - deleted products
     * - inactive products
     * - archived products
     */
    if (!currentProduct) {

      unavailable.push({
        productId: cartItem.productId,
        title: cartItem.title,
      })

      continue
    }


    /*
     * IMPORTANT:
     *
     * We use the CURRENT Firestore price.
     *
     * NOT:
     *
     * cartItem.price
     *
     * because cartItem.price came from
     * the customer's browser.
     */
    const currentPrice =
      Number(currentProduct.price || 0)


    const quantity =
      Math.max(
        1,
        Math.floor(
          Number(cartItem.quantity || 1)
        )
      )


    /*
     * Build a clean checkout item.
     *
     * Notice that the title, image, price,
     * type and category now come from Firestore.
     */
    items.push({
      productId: currentProduct.id,

      title: currentProduct.title,

      type: currentProduct.type,

      category: currentProduct.category,

      price: currentPrice,

      thumbnailUrl:
        currentProduct.thumbnailUrl ||
        currentProduct.image ||
        '',

      quantity,

      lineTotal:
        currentPrice * quantity,
    })
  }


  /*
   * Calculate the checkout total using
   * CURRENT FIRESTORE PRICES.
   */
  const total = items.reduce(
    (sum, item) =>
      sum + item.lineTotal,
    0
  )


  /*
   * Checkout is only considered valid if
   * every cart item is still available.
   */
  return {
    valid:
      unavailable.length === 0 &&
      items.length > 0,

    items,

    unavailable,

    total,
  }
}