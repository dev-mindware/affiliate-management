"use client";

import { 
    LeadDetailsModal,
    RequestWithdrawalModal,
    RankingModal,
    NotificationDetailsModal,
    SimulatorModal
} from "./";
import { LeadFormModal } from "../leads/lead-form-modal";

export function AffiliateModalProvider() {
    return (
        <>
            <RequestWithdrawalModal />
            <LeadDetailsModal />
            <RankingModal />
            <NotificationDetailsModal />
            <SimulatorModal />
            <LeadFormModal />
        </>
    );
}
