export interface User {
  id: string
  name: string
  email: string
  role: 'user' | 'admin'
  avatar?: string
}

export interface Product {
  _id: string
  name: string
  description: string
  price: number
  comparePrice?: number
  images: string[]
  category: {
    _id: string
    name: string
  },
  brand?: string
  stock: number
  ratings: number
  numOfReviews: number
  features: string[]
  isActive: boolean
  createdAt: string
  updatedAt: string
}

export interface CartItem {
  _id: string
  product: Product
  quantity: number
  variant?: {
    name: string
    option: string
  }
}

export interface Order {
  _id: string
  orderNumber: string
  user: User
  orderItems: OrderItem[]
  shippingAddress: ShippingAddress
  paymentMethod: 'stripe' | 'cash'
  paymentResult?: PaymentResult
  itemsPrice: number
  taxPrice: number
  shippingPrice: number
  totalPrice: number
  orderStatus: 'pending' | 'processing' | 'shipped' | 'delivered' | 'cancelled'
  isPaid: boolean
  paidAt?: string
  isDelivered: boolean
  deliveredAt?: string
  trackingNumber?: string
  createdAt: string
  updatedAt: string
}

export interface OrderItem {
  _id: string
  product: string
  name: string
  price: number
  image: string
  quantity: number
  variant?: {
    name: string
    option: string
  }
}

export interface ShippingAddress {
  street: string
  city: string
  state: string
  country: string
  zipCode: string
  phone: string
}

export interface PaymentResult {
  id: string
  status: string
  updateTime: string
  emailAddress: string
}

export interface Review {
  _id: string
  product: string
  user: User
  name: string
  rating: number
  comment: string
  images?: string[]
  helpfulVotes: number
  verified: boolean
  createdAt: string
  updatedAt: string
}