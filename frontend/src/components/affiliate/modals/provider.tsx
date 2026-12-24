"use client";

import { 
    RequestWithdrawalModal,
    RankingModal,
    NotificationDetailsModal,
    SimulatorModal
} from "./";

export function AffiliateModalProvider() {
    return (
        <>
            <RequestWithdrawalModal />
            <RankingModal />
            <NotificationDetailsModal />
            <SimulatorModal />
        </>
    );
}
