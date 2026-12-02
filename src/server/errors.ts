// Base ou service extérieur injoignable : l'API répond 503 avec un message français.
export class ServiceUnavailableError extends Error {
  constructor(options?: ErrorOptions) {
    super('Service indisponible', options);
    this.name = 'ServiceUnavailableError';
  }
}
