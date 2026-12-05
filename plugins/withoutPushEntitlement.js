/**
 * Push yetkisini, yani aps-environment'ı iOS yetki dosyasından çıkarır.
 *
 * Günlük hatırlatma telefonun yerel bildirimidir; yerel bildirim bu yetkiyi istemez. Ama
 * expo-notifications'ın derleme eklentisi paket yüklü olunca app.json'da yazmasa da Expo
 * tarafından kendiliğinden uygulanır ve yetkiyi ekler; EAS de buna bakıp App ID'de Push
 * Notifications'ı açar. Kullanılmayan bir yetenek uygulamada durmasın diye silinir.
 *
 * Sıra: Expo yetki dosyası değişikliklerini kayıt sırasının tersine çalıştırır. Bu eklenti
 * app.json'da yazdığı için Expo'nun kendiliğinden eklediği bildirim eklentisinden önce kaydolur,
 * dolayısıyla ondan sonra çalışır ve onun eklediği anahtarı görür. Sonuç
 * npx expo config --type introspect ile ve ios-native iş akışında denetlenir.
 */
const { withEntitlementsPlist } = require('expo/config-plugins');

module.exports = function withoutPushEntitlement(config) {
  return withEntitlementsPlist(config, (config) => {
    delete config.modResults['aps-environment'];
    return config;
  });
};
