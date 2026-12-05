import ExpoModulesCore

// Game Center'ı JavaScript'e bağlar; asıl iş GameCenterKit.swift'te. JavaScript tarafı
// src/services/gameCenter.ts. Hiçbir fonksiyon hata fırlatmaz: oyun Game Center olmadan da
// aynı çalışır, başarısız istek false ya da null döner.
public class GameCenterModule: Module {
  private let kit = GameCenterKit()

  public func definition() -> ModuleDefinition {
    Name("GameCenter")

    // Eşzamanlı fonksiyon JavaScript iş parçacığında çalışır; yalnızca bir özellik okur
    Function("isSignedIn") { () -> Bool in
      self.kit.isSignedIn
    }

    AsyncFunction("signIn") { (interactive: Bool, promise: Promise) in
      self.kit.signIn(interactive: interactive, present: { [weak self] controller in
        self?.present(controller)
      }) { signedIn in
        promise.resolve(signedIn)
      }
    }.runOnQueue(.main)

    AsyncFunction("submitScore") { (score: Int, context: Int, leaderboardID: String, promise: Promise) in
      self.kit.submitScore(score, context: context, leaderboardID: leaderboardID) { accepted in
        promise.resolve(accepted)
      }
    }.runOnQueue(.main)

    AsyncFunction("currentPeriodStart") { (leaderboardID: String, promise: Promise) in
      self.kit.currentPeriodStart(leaderboardID: leaderboardID) { start in
        promise.resolve(start)
      }
    }.runOnQueue(.main)

    AsyncFunction("showLeaderboard") { (leaderboardID: String, promise: Promise) in
      let shown = self.kit.showLeaderboard(leaderboardID) { [weak self] controller in
        self?.present(controller)
      }
      promise.resolve(shown)
    }.runOnQueue(.main)
  }

  // Ekranın en üstündeki görünümün üstünde açar; açık bir pencere varsa onun üstünde
  private func present(_ controller: UIViewController) {
    appContext?.utilities?.currentViewController()?.present(controller, animated: true)
  }
}
