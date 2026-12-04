import { createApp } from 'vue'
import { createPinia } from 'pinia'
import router from './router'
import App from './App.vue'
import './styles.css'
import './api'
import i18n from './i18n'
import { refreshAccessToken } from './auth/tokenRefresh'
import { Quasar, Notify, ClosePopup,
	QLayout, QHeader, QFooter, QToolbar, QToolbarTitle, QPageContainer, QPage, QBtn, QBtnToggle, QSpace,
	QCard, QCardSection, QCardActions, QForm, QInput, QSelect, QDialog, QSpinner, QDate, QPopupProxy,
	QSeparator, QTooltip, QTabs, QTab, QTabPanels, QTabPanel, QRouteTab, QIcon,
	QTimeline, QTimelineEntry, QToggle, QBadge, QTable, QTd, QAvatar, QChip,
	QCheckbox, QItem, QItemSection, QItemLabel, QList, QMarkupTable
} from 'quasar'
import 'quasar/dist/quasar.css'

const app = createApp(App)
app.use(createPinia())
app.use(router)
app.use(Quasar, {
	plugins: { Notify },
	directives: { ClosePopup },
	components: {
		QLayout, QHeader, QFooter, QToolbar, QToolbarTitle, QPageContainer, QPage, QBtn, QBtnToggle, QSpace,
		QCard, QCardSection, QCardActions, QForm, QInput, QSelect, QDialog, QSpinner, QDate, QPopupProxy,
		QSeparator, QTooltip, QTabs, QTab, QTabPanels, QTabPanel, QRouteTab, QIcon,
		QTimeline, QTimelineEntry, QToggle, QBadge, QTable, QTd, QAvatar, QChip,
		QCheckbox, QItem, QItemSection, QItemLabel, QList, QMarkupTable
	}
})
app.use(i18n)

async function trySilentRefresh() {
	// Only attempt silent refresh if we know a refresh cookie was previously issued
	if (localStorage.getItem('hc_has_refresh') !== '1') return
	try {
		// stores and schedules the new token; clears the local session if it is gone
		await refreshAccessToken()
	} catch {
		// backend unreachable: keep the stored token, requests will retry via the interceptor
	}
}

async function boot() {
	await trySilentRefresh()
	app.mount('#app')
}

boot()
