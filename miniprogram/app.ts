declare const App: any;

App({
  globalData: {
    pendingInviteCode: "" as string,
    targetAtlasTab: "my" as "my" | "our",
    targetMySubTab: "wishes" as "wishes" | "memories" | "future",
    openExperienceId: "" as string,
    pendingCollectExperience: null as any,
    authRedirecting: false as boolean,
  },

  onLaunch(options: any) {
    if (options?.query?.inviteCode) {
      this.globalData.pendingInviteCode = String(options.query.inviteCode);
    }
  },

  onShow(options: any) {
    if (options?.query?.inviteCode) {
      this.globalData.pendingInviteCode = String(options.query.inviteCode);
    }
  },
});
