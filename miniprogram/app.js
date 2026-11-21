"use strict";
App({
    globalData: {
        pendingInviteCode: "",
        targetAtlasTab: "my",
        targetMySubTab: "wishes",
        openExperienceId: "",
        pendingCollectExperience: null,
        authRedirecting: false,
    },
    onLaunch(options) {
        if (options?.query?.inviteCode) {
            this.globalData.pendingInviteCode = String(options.query.inviteCode);
        }
    },
    onShow(options) {
        if (options?.query?.inviteCode) {
            this.globalData.pendingInviteCode = String(options.query.inviteCode);
        }
    },
});
