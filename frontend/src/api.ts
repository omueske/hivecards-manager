import { OpenAPI } from './api-client/core/OpenAPI'
import { DefaultService } from './api-client/services/DefaultService'
import { getToken } from './auth/token'
import { apiBase } from './apiBase'
import { installAuthInterceptor } from './auth/http'

OpenAPI.BASE = apiBase()
OpenAPI.TOKEN = () => getToken() || undefined
OpenAPI.WITH_CREDENTIALS = true

// refresh + retry on 401, logout when the session is gone
installAuthInterceptor()

export { DefaultService }
