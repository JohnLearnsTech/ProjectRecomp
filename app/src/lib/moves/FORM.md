# Form rules behind the exercise drawings

Every drawing in `library.ts` belongs to a family below, and `form.ts` turns that family's rules
into measurements of the drawn figure (joint angles, alignment, where hands and feet end up).
`test/moves.test.ts` fails if any drawing breaks a rule, so a wrong pose cannot ship.

Where sources disagree, the rule takes the conservative reading (less range, more upright,
softer joints). Angles are interior joint angles: 180° is straight.

Researched December 2026. Sources are listed per family.

## Rules that hold for every drawing
- Hands and feet reach exactly where the exercise puts them (on the bar, the counter, the floor):
  nothing floats or sinks.
- Knees and elbows only bend the way joints bend (no hyperextension, no backward knees).
- No joint locks out hard under load: working knees and elbows stay at or below 178°.

## Squat family (goblet squat to box, chair squat, sit-to-stand, Smith, hack squat)
- Start and finish standing tall: knees ≥ 165°, torso within 8° of upright.
- Bottom: knees 75–115° (thighs near parallel, or the chair seat).
- Torso stays up: lean ≤ 45° (goblet), ≤ 50° for sit-to-stand, where the chest comes forward over the feet.
- Heels stay down. Knees travel forward no more than a little past the toes.
- Hack squat: back stays on the pad (torso angle fixed through the rep), knees 80–100° at the bottom.
- Sources: [NASM goblet squat](https://www.nasm.org/resource-center/exercise-library/goblet-squat),
  [Healthline](https://healthline.com/health/fitness-exercise/dumbbell-goblet-squat),
  [Physitrack sit to stand](https://www.physitrack.com/en-gb/exercise-library/how-to-perform-the-sit-to-stand-exercise),
  [South Tees NHS sit to stand](https://www.southtees.nhs.uk/resources/sit-to-stand-from-chair-combined/),
  [StrengthLog hack squat](https://www.strengthlog.com/hack-squat-machine/),
  [Muscle & Strength hack squat](https://www.muscleandstrength.com/exercises/hack-squat.html).

## Wall sit
- Knees 80–100°, knees stacked over the ankles, thighs level, back flat on the wall.
- Sources: [Cleveland Clinic](https://health.clevelandclinic.org/wall-sits),
  [Michigan Medicine](https://uofmhealth.org/health-library/abo6369).

## Lunge family (split squat, reverse and walking lunge)
- Bottom: front knee 75–105°, back knee 75–110° and roughly under the hip, torso within 15° of upright.
- Front heel stays down; back heel up on the toes.
- Sources: [Lifetime: split squat and lunge errors](https://experiencelife.lifetime.life/article/watch-out-for-these-common-split-squat-and-lunge-errors/),
  [Garage Gym Reviews split squats](https://www.garagegymreviews.com/split-squats),
  [Anytime Fitness lunge](https://www.anytimefitness.com/blog/proper-lunge-form-to-build-lower-body-strength).

## Step-up
- Whole foot on the step; the working knee starts bent (≥ 70°) and finishes straight with the body upright over it.
- Sources: [MasterClass step-ups](https://www.masterclass.com/articles/step-ups-exercise-guide),
  [Livestrong step-up mistakes](https://livestrong.com/article/13769129-step-up-exercise-mistakes).

## Hinge family (Romanian deadlift, pull-through, back extension, single-leg RDL)
- Knees soft and nearly constant: 145–178°, changing no more than 20° through the rep.
- The hips move back; the torso hinges to 55–90° from upright, never past level, back straight.
- Romanian deadlift: weights stay close to the legs and stop around mid-shin.
- Single-leg: the free leg stays in line with the torso (within 20°).
- Back extension: the top is a straight line from shoulders to heels, never arched past it.
- Sources: [NASM DB Romanian deadlift](https://www.nasm.org/resource-center/exercise-library/dumbbell-romanian-deadlift),
  [Peloton RDL](https://onepeloton.com/blog/how-to-do-a-rdl),
  [BarBend single-leg RDL](https://barbend.com/single-leg-romanian-deadlift/),
  [MasterClass pull-through](https://www.masterclass.com/articles/cable-pull-through-guide),
  [MasterClass back extension](https://www.masterclass.com/articles/back-extension-exercise-guide),
  [Rogue back extension](https://www.roguefitness.com/gb/theindex/video/movement-demo-back-extensions).

## Sumo deadlift (dumbbell)
- Stance clearly wider than the hips; knees out over the feet, not caving in; weight between the legs; chest up.
- Sources: [Peloton sumo deadlift](https://www.onepeloton.com/blog/sumo-deadlift),
  [Garage Gym Reviews dumbbell deadlifts](https://www.garagegymreviews.com/how-to-deadlift-with-dumbbells).

## Bridge family (hip thrust, glute bridge)
- Top: shins vertical, knees 75–105°, shoulders-hips-knees in one line, never arched above it.
- Upper back on the bench edge; chin tucked.
- Sources: [Bret Contreras](https://bretcontreras.com/how-to-hip-thrust/),
  [Healthline hip thrusts](https://www.healthline.com/health/fitness-exercise/hip-thrusts),
  [MasterClass](https://www.masterclass.com/articles/barbell-hip-thrust-guide).

## Push-up and plank family
- The body is one straight line, head to heels (to knees for knee push-ups), every frame: hips neither sag nor pike.
- Push-ups: arms start long (≥ 155°), the chest comes toward the edge (elbows 60–110° at the bottom), hands on the surface edge.
- Side and reverse plank: the supporting hand or elbow is under the shoulder.
- Sources: [NASM incline push-up](https://www.nasm.org/resource-center/exercise-library/incline-push-up),
  [StrengthLog incline push-up](https://www.strengthlog.com/incline-push-up/),
  [Livestrong incline push-up](https://livestrong.com/article/13771717-incline-push-up),
  [Peloton side plank](https://www.onepeloton.com/blog/side-planks),
  [Nike plank variations](https://www.nike.com/a/plank-variations).

## Press family (chest and overhead)
- Bottom: elbows 70–115°, forearms in line with the direction of the press (wrists over elbows).
- Top: arms long (≥ 150°) without a hard lockout.
- Bench presses: elbows about 45° from the body (shown side on as the elbow below the bench line).
- Overhead: start at shoulder height, finish with the hands over the shoulders, torso upright with no back arch (≤ 8°).
- Sources: [MasterClass DB bench press](https://www.masterclass.com/articles/dumbbell-bench-presses),
  [Peloton incline DB press](https://www.onepeloton.com/blog/incline-dumbbell-chest-press),
  [Cleveland Clinic bench press](https://health.clevelandclinic.org/bench-press-form),
  [MasterClass DB overhead press](https://www.masterclass.com/articles/dumbbell-overhead-press-guide),
  [Healthline Arnold press](https://www.healthline.com/health/arnold-press).

## Row family
- Start with the arm long (≥ 150°); finish with the elbow behind the body and the hand at the lower ribs.
- The torso holds its angle (no rocking, within 10°): upright when seated, hinged when bent over, back flat.
- Sources: [Cleveland Clinic dumbbell rows](https://health.clevelandclinic.org/dumbbell-rows),
  [Garage Gym Reviews chest-supported row](https://www.garagegymreviews.com/chest-supported-row),
  [Healthline seated row](https://www.healthline.com/health/seated-row),
  [MasterClass seated cable row](https://www.masterclass.com/articles/seated-cable-row-guide).

## Pulldown family
- Lean back slightly (0–25°), arms long overhead at the top.
- Pull to the upper chest: never behind the neck and not down to the stomach.
- Straight-arm pulldown: elbows stay nearly straight (≥ 155°), slight forward lean, hands sweep to the thighs.
- Sources: [Healthline lat pulldown](https://www.healthline.com/health/fitness/lat-pulldown),
  [NASM lat pulldown biomechanics](https://blog.nasm.org/biomechanics-of-the-lat-pulldown),
  [Muscle & Strength straight-arm pulldown](https://www.muscleandstrength.com/exercises/straight-arm-lat-pull-down.html).

## Rear-shoulder family (face pull, W-pull, pull-apart, reverse fly, reverse pec-deck)
- Face pull: the rope comes to the face with the elbows high (at or above shoulder height).
- Pull-apart and reverse pec-deck: arms at shoulder height, soft elbows.
- Reverse fly: torso hinged at least 45°, soft fixed elbows, arms rise no higher than the shoulders.
- Sources: [NSCA face pull](https://www.nsca.com/education/articles/kinetic-select/face-pull-machine),
  [MasterClass face pull](https://www.masterclass.com/articles/face-pull-exercise-guide),
  [MasterClass band pull-apart](https://www.masterclass.com/articles/band-pull-apart-guide),
  [WebMD reverse fly](https://www.webmd.com/fitness-exercise/how-to-reverse-fly),
  [Sweat bent-over reverse fly](https://sweat.com/exercises/bent-over-reverse-fly.md).

## Lateral raise
- Soft, fixed elbows (145–178°); raise to shoulder height and no higher; torso still.
- Sources: [Peloton lateral raises](https://www.onepeloton.com/blog/lateral-raises),
  [Lifetime: lateral raise](https://experiencelife.lifetime.life/article/break-it-down-the-lateral-raise/).

## Arms: curls and triceps
- Curls: upper arm stays by the side (within 15° of vertical); arm long at the bottom, weight near the shoulder at the top; no swing.
- Preacher curl: the upper arm stays on the pad (angle fixed).
- Pushdowns: elbows pinned at the sides (within 20°), forearms finish straight down.
- Overhead extensions: upper arms point up beside the head (within 30°); the forearm drops behind the head.
- Kickback: hinged torso, upper arm along the body, forearm from vertical to straight back.
- Sources: [Peloton biceps curl](https://www.onepeloton.com/blog/biceps-curl),
  [MasterClass dumbbell curl](https://www.masterclass.com/articles/dumbbell-curl-guide),
  [Garage Gym Reviews triceps pushdown](https://www.garagegymreviews.com/tricep-pushdown),
  [Healthline overhead triceps extension](https://www.healthline.com/health/fitness/overhead-triceps-extension),
  [Garage Gym Reviews kickbacks](https://www.garagegymreviews.com/triceps-kickbacks).

## Core
- Pallof press: torso square and upright, hands press straight out from the middle of the chest; nothing turns.
- Chops: arms nearly straight, diagonal from above one shoulder to the opposite hip, turning from the trunk.
- Suitcase carry or hold: torso upright, shoulders level, arm long at the side.
- Knee-to-elbow and march: torso upright; the knee rises to about hip height.
- Sources: [StrengthLog Pallof press](https://www.strengthlog.com/pallof-press/),
  [BarBend Pallof press](https://barbend.com/pallof-press),
  [StrengthLog cable wood chop](https://www.strengthlog.com/cable-machine-wood-chop-high-to-low/),
  [NSCA loaded carries](https://www.nsca.com/education/articles/nsca-coach/increase-hip-and-trunk-stability-with-loaded-carries/),
  [BarBend farmer's carry](https://barbend.com/farmers-carry/),
  [Physitrack standing knee to elbow](https://us.physitrack.com/home-exercise-video/standing-knee-to-elbow---alternating-sides).

## Legs on machines and calves
- Leg press: bottom knees 80–105°, top short of lockout, back on the pad.
- Leg extension: from about 90° to nearly straight. Leg curls: hips stay down; from straight to about 90°.
- Calf raises: heels drop below the step, rise onto the toes; knees straight standing, about 90° seated.
- Sources: [NASM leg press](https://www.nasm.org/resource-center/exercise-library/leg-press),
  [Mayo Clinic leg press](https://www.mayoclinic.org/healthy-lifestyle/fitness/multimedia/leg-press/vid-20084684),
  [NASM lying leg curl](https://www.nasm.org/resource-center/exercise-library/lying-leg-curl),
  [NASM seated leg curl](https://www.nasm.org/resource-center/exercise-library/seated-leg-curl),
  [Michigan Medicine heel raise on a step](https://uofmhealth.org/health-library/abk7469),
  [Muscle & Strength seated calf raise](https://www.muscleandstrength.com/exercises/seated-calf-raise.html).

## Standing band leg curl and hip abduction
- Leg curl: standing leg straight, torso upright (within 8°), the working thigh stays near vertical (within 15°,
  not flaring behind), the heel curls toward the glute to about 90°.
- Hip abduction: torso upright with no lean away (within 4°), toes forward, both knees long, the leg moves out
  20-45° and the hips stay put.
- Sources: [WorkoutLabs standing band hamstring curl](https://workoutlabs.com/exercise-guide/standing-supported-resistance-band-hamstring-curls/),
  [PureGym banded hamstring curl](https://www.puregym.com/exercises/legs/hamstring-exercises/hamstring-curls/banded-hamstring-curl/),
  [WebMD hip abduction](https://webmd.com/fitness-exercise/how-to-do-hip-abduction-exercises),
  [Physitrack standing resisted hip abduction](https://us.physitrack.com/home-exercise-video/resisted-hip-abduction-%2528standing%2529).

## Stretches and mobility
- Calf stretch: back knee straight, back heel down. Ankle rocks: heel stays down as the knee goes past the toes.
- Doorway chest: elbow at shoulder height on the frame, step through gently.
- Hip flexor: tall torso (within 10°), back leg long, pelvis tucked.
- Hamstring: heel on the step, knee long, hinge from the hips with a flat back.
- Wall slides: back and arms on the wall; arms slide up without shrugging.
- Figure-4: sit tall, ankle over the opposite knee, lean forward from the hips.
- Neck side-bend: ear toward shoulder, gently (≤ 35°), shoulders level.
- Lat stretch: hands on the counter edge, arms in line with the torso, hips back, chest sinks.
- Range of motion. A stretch goes to a joint's end range, never past what a joint can do, and starts from a taller,
  easier position so the drawing shows the move into it:
  - Calf stretch (knee straight): back shin 12-24° forward at the stretch. Standing, knee-straight ankle bend
    averages about 25°, and tight calves are common.
  - Ankle rocks (knee bent): front shin from about upright to 25-38° forward. Knee-bent ankle bend averages
    about 39°; under 30° counts as stiff.
  - Hip flexor: back leg 12-28° behind the torso with the torso tall. Hip extension averages about 17°, and the
    pelvic tuck adds to it, so a short stance is a full stretch. Front knee stays long (140°+).
  - Doorway chest: upper arm 20-38° behind the body at the stretch (shoulder horizontal abduction is about 45°
    at most), from close to the frame.
  - Hamstring: raised-leg hip flexion 55-85° (straight-leg hip flexion is 70-90° in most people).
  - Torso rotation: 25-40° each way with the hips still (thoracolumbar rotation is about 30°).
  - Neck side-bend: 25-35° (about 45° is a full range).
  - Range sources: [Normal weight-bearing dorsiflexion, knee straight and bent](https://pmc.ncbi.nlm.nih.gov/articles/PMC4118219),
    [Gastrocnemius tightness in the population](https://pubmed.ncbi.nlm.nih.gov/30321953/),
    [Physiopedia range of motion norms](https://www.physio-pedia.com/Range_of_Motion_Normative_Values),
    [Joint range of motion table](https://wikem.org/wiki/Range_of_motion_by_joint).
- Sources: [Illinois Extension wall calf stretch](https://eat-move-save.extension.illinois.edu/move/exercise/wall-calf-stretch),
  [Michigan Medicine stretching](https://hr.umich.edu/node/189818),
  [Physitrack wall slide](https://www.physitrack.com/exercise-library/how-to-perform-the-wall-slide-exercise),
  [Hinge Health wall slides](https://www.hingehealth.com/resources/articles/wall-slides/),
  [Peloton figure-4 stretch](https://www.onepeloton.com/blog/figure-4-stretch),
  [Harvard Health: a flexible way to stretch](https://www.health.harvard.edu/staying-healthy/a-flexible-way-to-stretch).
