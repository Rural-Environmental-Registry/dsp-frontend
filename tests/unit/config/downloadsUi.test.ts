import { describe, expect, it } from 'vitest'
import {
  formatDownloadLabel,
  resolveDownloadsUiConfig,
} from '@/config/downloadsUi'
import { FALLBACK_INSTALLATION_CONFIG } from '@/config/installationConfigFallback'
import type { InstallationConfig } from '@/types/installationConfig'

describe('downloadsUi', () => {
  describe('resolveDownloadsUiConfig', () => {
    it('should use the downloads title and hierarchy labels', () => {
      const config = resolveDownloadsUiConfig(FALLBACK_INSTALLATION_CONFIG)

      expect(config.formTitle).toBe('Download public data')
      expect(config.level1Label).toBe('Level 1')
      expect(config.level2Label).toBe('Level 2')
      expect(config.themeLabel).toBe('Theme')
      expect(config.themePlaceholder).toBe('All themes')
    })

    it('should follow configured hierarchy labels and placeholders', () => {
      const installation: InstallationConfig = {
        ...FALLBACK_INSTALLATION_CONFIG,
        hierarchy: [
          { key: 'level1', label: 'Country', placeholder: 'Select country', order: 1 },
          { key: 'level2', label: 'Region', placeholder: 'Select region', order: 2 },
          { key: 'level3', label: 'District', placeholder: 'Select district', order: 3 },
        ],
      }

      const config = resolveDownloadsUiConfig(installation)

      expect(config.level1Label).toBe('Country')
      expect(config.level2Label).toBe('Region')
      expect(config.level2Placeholder).toBe('Select region')
      expect(config.level3Label).toBe('District')
      expect(config.level3Placeholder).toBe('Select district')
    })

    it('should fallback theme labels when theme field is absent', () => {
      const installation: InstallationConfig = {
        ...FALLBACK_INSTALLATION_CONFIG,
        screens: {
          ...FALLBACK_INSTALLATION_CONFIG.screens,
          downloads: {
            ...FALLBACK_INSTALLATION_CONFIG.screens.downloads,
            theme: null,
          },
        },
      }

      const config = resolveDownloadsUiConfig(installation)

      expect(config.themeLabel).toBe('Theme')
      expect(config.themePlaceholder).toBe('All themes')
    })
  })

  describe('formatDownloadLabel', () => {
    it('should use configured label for known formats', () => {
      expect(formatDownloadLabel('csv')).toBe('CSV')
    })

    it('should uppercase unknown formats', () => {
      expect(formatDownloadLabel('shp')).toBe('SHP')
    })
  })
})
