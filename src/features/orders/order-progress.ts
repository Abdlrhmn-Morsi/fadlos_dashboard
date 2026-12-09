import { OrderStatus } from '../../types/order-status';
export function orderProgress(status: string, hasAssignedDriver = false) {
    const stages = [
        OrderStatus.PENDING,
        OrderStatus.CONFIRMED,
        OrderStatus.PREPARING,
        OrderStatus.READY,
        OrderStatus.OUT_FOR_DELIVERY,
        status === OrderStatus.RETURNED
            ? OrderStatus.RETURNED
            : OrderStatus.DELIVERED,
    ];
    const index = stages.findIndex((stage) => stage === status);
    return {
        stages,
        current:
            status === OrderStatus.DRIVER_ASSIGNED
                ? stages.indexOf(OrderStatus.READY)
                : index,
        next:
            status === OrderStatus.READY && !hasAssignedDriver
                ? null
                : index >= 0 && index < stages.length - 1
                  ? stages[index + 1]
                  : null,
    };
}
