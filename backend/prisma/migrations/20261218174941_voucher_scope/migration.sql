-- CreateEnum
CREATE TYPE "VoucherScope" AS ENUM ('SHIPPING', 'PRODUCT');

-- AlterTable
ALTER TABLE "Order" ADD COLUMN     "voucherScope" "VoucherScope";

-- AlterTable
ALTER TABLE "VoucherDefinition" ADD COLUMN     "scope" "VoucherScope" NOT NULL DEFAULT 'SHIPPING';
