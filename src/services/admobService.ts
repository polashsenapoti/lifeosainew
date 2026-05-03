import { 
  AdMob, 
  BannerAdOptions, 
  BannerAdSize, 
  BannerAdPosition, 
  AdOptions, 
  RewardAdOptions
} from '@capacitor-community/admob';

export const ADMOB_APP_ID = 'ca-app-pub-4450534993020415~1052462480';
export const BANNER_AD_UNIT_ID = 'ca-app-pub-4450534993020415/1462466537';
// Placeholders for Interstitial and Rewarded ads (using test IDs if not provided)
export const INTERSTITIAL_AD_UNIT_ID = 'ca-app-pub-3940256099942544/1033173712'; // Test ID
export const REWARDED_AD_UNIT_ID = 'ca-app-pub-3940256099942544/5224354917'; // Test ID

class AdMobService {
  private isInitialized = false;

  async initialize() {
    if (this.isInitialized) return;

    try {
      await AdMob.initialize({
        initializeForTesting: false,
      });
      this.isInitialized = true;
      console.log('AdMob Initialized');
    } catch (e) {
      console.error('AdMob initialization failed', e);
    }
  }

  async showBanner() {
    const options: BannerAdOptions = {
      adId: BANNER_AD_UNIT_ID,
      adSize: BannerAdSize.ADAPTIVE_BANNER,
      position: BannerAdPosition.BOTTOM_CENTER,
      margin: 80, // High enough to avoid bottom navigation
      isTesting: false,
    };

    try {
      await AdMob.showBanner(options);
    } catch (e) {
      console.error('Failed to show banner', e);
    }
  }

  async hideBanner() {
    try {
      await AdMob.hideBanner();
    } catch (e) {
      console.error('Failed to hide banner', e);
    }
  }

  async prepareInterstitial() {
    const options: AdOptions = {
      adId: INTERSTITIAL_AD_UNIT_ID,
      isTesting: true, // Set to true since user didn't provide specific ID yet
    };
    await AdMob.prepareInterstitial(options);
  }

  async showInterstitial() {
    try {
      await AdMob.showInterstitial();
    } catch (e) {
      console.error('Failed to show interstitial', e);
    }
  }

  async prepareRewardVideoAd() {
    const options: RewardAdOptions = {
      adId: REWARDED_AD_UNIT_ID,
      isTesting: true, // Set to true since user didn't provide specific ID yet
    };
    await AdMob.prepareRewardVideoAd(options);
  }

  async showRewardVideoAd(): Promise<any> {
    try {
      const reward = await AdMob.showRewardVideoAd();
      return reward;
    } catch (e) {
      console.error('Failed to show rewarded ad', e);
      return null;
    }
  }
}

export const admobService = new AdMobService();
