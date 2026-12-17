import { FatalError } from "workflow"
import { ApiRequestError, createReturn, getOrder, notifyReturnInProcess, preauthorizeRefund } from "@/lib/api"
import { type Order, RETURNABLE_STATUSES } from "@/lib/types"

async function getOrderStep(orderId: string): Promise<Order> {
  "use step"
  try {
    return await getOrder(orderId)
  } catch (error) {
    if (error instanceof ApiRequestError && error.status === 404) {
      throw new FatalError("Order not found.")
    }
    throw error
  }
}

async function notifyStep(orderId: string) {
  "use step"
  await notifyReturnInProcess(orderId)
}

async function preauthorizeRefundStep(orderId: string) {
  "use step"
  return preauthorizeRefund(orderId)
}

async function createReturnStep(orderId: string, reason: string, items: { productId: string; quantity: number }[]) {
  "use step"
  return createReturn({ orderId, reason, items })
}

export async function returnFlow(orderId: string, reason: string) {
  "use workflow"

  const order = await getOrderStep(orderId)
  if (!RETURNABLE_STATUSES.includes(order.status)) {
    throw new FatalError(`Order is ${order.status} and can't be returned.`)
  }

  await notifyStep(order.id)
  const refund = await preauthorizeRefundStep(order.id)
  const filed = await createReturnStep(
    order.id,
    reason,
    order.items.map(({ productId, quantity }) => ({ productId, quantity })),
  )

  return {
    orderId: order.id,
    returnId: filed.id,
    returnStatus: filed.status,
    refundAmount: refund.amount,
    currency: refund.currency,
  }
}
