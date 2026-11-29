// 시대 자료를 모으는 곳이에요. 각 시대 파일(data/eras/*.js)이 HISTORY.addEra({...})로 자기 내용을 넣어요.
window.HISTORY = {
  eras: [],
  addEra(era) { this.eras.push(era); }
};
