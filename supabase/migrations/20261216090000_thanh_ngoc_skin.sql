alter table game.character_appearances
  drop constraint character_appearances_check,
  add constraint character_appearances_check
    check (
      skin in ('default', 'thanh-ngoc')
      or (appearance = 'female' and skin in ('nguyet-hoa', 'truc-anh'))
      or (appearance = 'male' and skin = 'lam-phong')
    );
