export class UserInfo {
  ID: string;
  GUID: string;
  Role: number;
  Status: string;
  Name: string;
  UserName: string;

  constructor() {
    this.ID = 'ID';
    this.GUID = 'GUID';
    this.Role = 0;
    this.Name = 'Name';
    this.UserName = 'UserName';
    this.Status = 'no';
  }
  constructor2(GUID: string, Role: number, Status: string, Name: string, UserName: string) {
    this.GUID = GUID;
    this.Role = Role;
    this.Name = Name;
    this.UserName = UserName;
    this.Status = Status;
  }
}
export default { UserInfo };
