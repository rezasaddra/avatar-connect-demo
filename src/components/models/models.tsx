import { Providers } from './providers';

export function Models() {
  return (
    <div className="w-full max-w-4xl mx-auto p-6 space-y-6">
      <div className="text-center space-y-4">
        <h1 className="text-3xl font-bold">Models Playground</h1>
        <p className="text-sm text-muted-foreground">
          Explore and configure available LLM providers for your application.
        </p>
      </div>
      <Providers />
    </div>
  );
}
