import Foundation

/// Saved places stay on this device. The page keeps them in the web view's storage, and iOS would copy that to iCloud or to a computer with every backup of the phone.
/// Marking the folder leaves it out. Settings, plans and flight records live in the same storage, so they are left out with it.
enum LocalOnly {
    /// Where iOS keeps the storage of the app's own web view.
    static var webData: URL? {
        FileManager.default.urls(for: .libraryDirectory, in: .userDomainMask).first?.appendingPathComponent("WebKit", isDirectory: true)
    }

    /// Leaves a folder and everything in it out of backups. The folder is made when it isn't there yet, so the very first place is covered too.
    @discardableResult
    static func keepOutOfBackups(_ folder: URL?) -> Bool {
        guard var folder else { return false }
        do {
            try FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
            var values = URLResourceValues()
            values.isExcludedFromBackup = true
            try folder.setResourceValues(values)
            folder.removeAllCachedResourceValues()
            return try folder.resourceValues(forKeys: [.isExcludedFromBackupKey]).isExcludedFromBackup == true
        } catch { return false }
    }
}
