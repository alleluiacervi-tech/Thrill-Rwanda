-- AlterTable
ALTER TABLE "flight_service_requests" ADD COLUMN     "details" JSONB,
ADD COLUMN     "payment_enquiry_id" UUID,
ADD COLUMN     "quote" JSONB;

-- CreateIndex
CREATE UNIQUE INDEX "flight_service_requests_payment_enquiry_id_key" ON "flight_service_requests"("payment_enquiry_id");

-- AddForeignKey
ALTER TABLE "flight_service_requests" ADD CONSTRAINT "flight_service_requests_payment_enquiry_id_fkey" FOREIGN KEY ("payment_enquiry_id") REFERENCES "enquiries"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
