import type { FileModel } from '@/model/model_pb.ts';
import { useFileStore } from '@/room/file/file/fileStore.ts';

const fileService = {
  list: {},

  setFileList(m: { [p: number]: FileModel }): any {
    const fileStore = useFileStore();

    this.list = m;

    const tmp = [];
    for (const k in m) {
      const f = m[k];
      if (!f) continue;
      if (f.pageCount < 1) continue;
      tmp.push(f);
      // fileStore.files.push(f)
    }
    fileStore.files = tmp;
  },
  getFileById(id: number): FileModel | null {
    const store = useFileStore();
    // @ts-ignore
     let f = store.files.find(f => f.ID === id);
     if (!f) return null;

    return f as FileModel;
  }
};

export default fileService;
