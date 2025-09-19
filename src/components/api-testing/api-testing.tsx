'use client';

import { useState } from 'react';
import { Play, CheckCircle, XCircle, Loader2, Info } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { API_ENDPOINTS, testAPIEndpoint, testAllAPIs, type APIEndpoint } from '@/lib/api-testing';

interface APITestResult {
  endpoint: APIEndpoint;
  status: 'idle' | 'testing' | 'success' | 'error';
  message?: string;
  responseTime?: number;
  data?: any;
}

export function ApiTesting() {
  // API testing state
  const [apiTests, setApiTests] = useState<APITestResult[]>(
    API_ENDPOINTS.map((endpoint) => ({
      endpoint,
      status: 'idle' as const,
    })),
  );

  const testSingleAPI = async (endpoint: APIEndpoint) => {
    setApiTests((prev) =>
      prev.map((test) =>
        test.endpoint.name === endpoint.name
          ? { ...test, status: 'testing', message: undefined, responseTime: undefined, data: undefined }
          : test,
      ),
    );

    const result = await testAPIEndpoint(endpoint);

    setApiTests((prev) =>
      prev.map((test) =>
        test.endpoint.name === endpoint.name
          ? {
              ...test,
              status: result.success ? 'success' : 'error',
              message: result.error || `Status: ${result.status}`,
              responseTime: result.responseTime,
              data: result.data,
            }
          : test,
      ),
    );
  };

  const runAllAPITests = async () => {
    // Set all to testing state
    setApiTests((prev) =>
      prev.map((test) => ({
        ...test,
        status: 'testing' as const,
        message: undefined,
        responseTime: undefined,
        data: undefined,
      })),
    );

    const results = await testAllAPIs();

    setApiTests((prev) =>
      prev.map((test) => {
        const result = results.find((r) => r.endpoint.name === test.endpoint.name);
        if (result) {
          return {
            ...test,
            status: result.result.success ? 'success' : 'error',
            message: result.result.error || `Status: ${result.result.status}`,
            responseTime: result.result.responseTime,
            data: result.result.data,
          };
        }
        return test;
      }),
    );
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'testing':
        return <Loader2 className="h-4 w-4 animate-spin text-blue-500" />;
      case 'success':
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      case 'error':
        return <XCircle className="h-4 w-4 text-red-500" />;
      default:
        return <div className="h-4 w-4 rounded-full bg-gray-300" />;
    }
  };

  return (
    <div className="w-full max-w-4xl mx-auto p-6 space-y-6">
      <div className="text-center space-y-4">
        <h1 className="text-3xl font-bold">API Testing</h1>
        <p className="text-sm text-muted-foreground">Test all API endpoints to ensure proper integration</p>

        <Button onClick={runAllAPITests} className="mb-6">
          <Play className="h-4 w-4 mr-2" />
          Test All APIs
        </Button>
      </div>

      <div className="space-y-4">
        {apiTests.map((test, index) => (
          <div key={index} className="p-4 border rounded-lg space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                {getStatusIcon(test.status)}
                <div>
                  <h3 className="font-medium">{test.endpoint.name}</h3>
                  <p className="text-xs text-muted-foreground">{test.endpoint.description}</p>
                </div>
              </div>
              <div className="flex items-center space-x-2">
                {test.responseTime && <Badge variant="outline">{test.responseTime}ms</Badge>}
                <Badge variant="secondary">{test.endpoint.method}</Badge>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => testSingleAPI(test.endpoint)}
                  disabled={test.status === 'testing'}
                >
                  {test.status === 'testing' ? <Loader2 className="h-3 w-3 animate-spin" /> : 'Test'}
                </Button>
              </div>
            </div>

            {test.message && (
              <div className="flex items-start space-x-2">
                <Info className="h-4 w-4 mt-0.5 text-muted-foreground flex-shrink-0" />
                <p className="text-sm text-muted-foreground">{test.message}</p>
              </div>
            )}

            {test.data && test.status === 'success' && (
              <details className="text-xs">
                <summary className="cursor-pointer text-muted-foreground hover:text-foreground">
                  Response Data
                </summary>
                <pre className="mt-2 p-2 bg-muted rounded text-xs overflow-auto max-h-32">
                  {JSON.stringify(test.data, null, 2)}
                </pre>
              </details>
            )}
          </div>
        ))}
      </div>

      <Separator />

      <div className="text-center space-y-4">
        <h3 className="font-medium">Test Summary</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
          <div className="flex flex-col items-center space-y-1">
            <span className="text-muted-foreground">Total Tests</span>
            <Badge variant="outline">{apiTests.length}</Badge>
          </div>
          <div className="flex flex-col items-center space-y-1">
            <span className="text-muted-foreground">Passed</span>
            <Badge variant="default">{apiTests.filter((t) => t.status === 'success').length}</Badge>
          </div>
          <div className="flex flex-col items-center space-y-1">
            <span className="text-muted-foreground">Failed</span>
            <Badge variant="destructive">{apiTests.filter((t) => t.status === 'error').length}</Badge>
          </div>
          <div className="flex flex-col items-center space-y-1">
            <span className="text-muted-foreground">Pending</span>
            <Badge variant="secondary">
              {apiTests.filter((t) => t.status === 'idle' || t.status === 'testing').length}
            </Badge>
          </div>
        </div>

        <p className="text-xs text-muted-foreground">
          Run API tests to verify your Azure integrations are working correctly
        </p>
      </div>
    </div>
  );
}
