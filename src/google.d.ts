interface Window {
  google?: {
    accounts: {
      id: {
        initialize(options: {
          client_id: string;
          callback: (answer: { credential: string }) => void;
          auto_select?: boolean;
        }): void;
        renderButton(element: HTMLElement, options: Record<string, string | number>): void;
        disableAutoSelect(): void;
      };
    };
  };
}
