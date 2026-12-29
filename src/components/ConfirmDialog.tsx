import * as Dialog from '@radix-ui/react-dialog';

export interface Question {
  title: string;
  body: string;
  yes: string;
  run: () => void;
}

export function ConfirmDialog({ ask, close }: { ask: Question | null; close: () => void }) {
  return (
    <Dialog.Root open={!!ask} onOpenChange={(open) => !open && close()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/45" />
        <Dialog.Content
          role="alertdialog"
          className="fixed top-1/2 left-1/2 z-50 w-[min(26rem,calc(100vw-2rem))] -translate-x-1/2 -translate-y-1/2 rounded-xl bg-white p-5"
        >
          <Dialog.Title className="wrap text-xl font-semibold">{ask?.title}</Dialog.Title>
          <Dialog.Description className="mt-2 text-mute">{ask?.body}</Dialog.Description>
          <div className="mt-5 flex flex-wrap justify-end gap-2">
            <Dialog.Close className="btn btn-line">Cancel</Dialog.Close>
            <button
              className="btn btn-main"
              onClick={() => {
                ask?.run();
                close();
              }}
            >
              {ask?.yes}
            </button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
