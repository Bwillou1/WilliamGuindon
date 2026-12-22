cask "dossier-journalistes" do
  version "1.0.1"
  sha256 :no_check

  url "https://github.com/Bwillou1/WilliamGuindon/releases/download/desktop-v#{version}/Dossier-Journalistes-SEM-26-003-#{version}-mac-#{Hardware::CPU.arm? ? "arm64" : "x64"}.dmg"
  name "Dossier Journalistes SEM-26-003"
  desc "Application hors-ligne du Dossier Journalistes SEM-26-003 avec synchronisation SHA-256"
  homepage "https://williamguindon.me/dossier-journalistes.html"

  app "Dossier Journalistes SEM-26-003.app"
end
