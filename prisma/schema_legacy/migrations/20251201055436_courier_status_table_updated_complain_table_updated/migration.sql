-- AddForeignKey
ALTER TABLE "Complain" ADD CONSTRAINT "Complain_agent_id_fkey" FOREIGN KEY ("agent_id") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
